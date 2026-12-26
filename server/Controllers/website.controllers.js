import crypto from "node:crypto"
import mongoose from "mongoose"
import generateResponse, { GenerationError } from "../config/openrouter.js"
import User from "../models/user.model.js"
import Website from "../models/website.model.js"
import { editPrompt, websiteResult } from "../utils/website-result.js"
import systemPrompt from "../utils/prompt.js"

const owned = req => ({ _id: req.params.id, user: req.user._id })
const missing = res => res.status(404).json({ message: "Website not found." })
const insufficient = res => res.status(402).json({ message: "Insufficient credits." })

export async function getAll(req, res) {
    res.json(await Website.find({ user: req.user._id }, "title slug deployed updatedAt").sort({ updatedAt: -1 }))
}

export async function getwebsitebyid(req, res) {
    const getWebsite = await Website.findOne(owned(req))
    if (!getWebsite) return missing(res)
    res.json({ getWebsite })
}

export async function deleteWebsite(req, res) {
    const result = await Website.deleteOne(owned(req))
    if (!result.deletedCount) return missing(res)
    res.sendStatus(204)
}

const failureMessages = {
    authorization: "The AI service could not authenticate. Please contact support.",
    provider_balance: "The AI service is temporarily unavailable due to its account limit.",
    rate_limit: "The AI service is rate-limited. Please wait before trying again.",
    request_rejected: "The AI service could not process this request. Try a shorter or different prompt.",
    timeout: "The AI took too long to respond. Please try again.",
    network: "The AI service could not be reached. Please try again.",
    incomplete_html: "The AI returned an incomplete website. Please try again.",
    invalid_response: "The AI returned an invalid response. Please try again.",
    invalid_patch: "The AI could not safely apply these changes. Please try again.",
    unchanged_website: "The AI did not produce a change. Try describing the change more specifically.",
    provider_unavailable: "The AI service is temporarily unavailable. Please try again."
}

async function generate(instructions, original = null) {
    const primary = process.env.OPENROUTER_MODEL || "openrouter/free"
    const free = primary === "openrouter/free" || primary.endsWith(":free")
    const fallback = primary.endsWith(":free") ? "openrouter/free" : primary
    const editing = original !== null
    const deadlines = editing ? [45000, 75000] : [90000, 120000]
    for (let attempt = 0; attempt < deadlines.length; attempt++) {
        const started = Date.now()
        try {
            // Give the fallback a fresh deadline instead of reusing an expired signal.
            const content = await generateResponse(instructions, {
                model: attempt === 0 ? primary : fallback,
                signal: AbortSignal.timeout(deadlines[attempt]),
                editing
            })
            const result = websiteResult(content, original)
            console.info("AI generation completed", { strategy: result.strategy, attempt: attempt + 1, elapsedMs: Date.now() - started })
            return result
        } catch (error) {
            const failure = error instanceof GenerationError ? error : new GenerationError("invalid_response")
            // Do not log prompts, model output, or credentials.
            console.warn("AI generation failed", { code: failure.code, providerStatus: failure.providerStatus, attempt: attempt + 1, elapsedMs: Date.now() - started })
            if (!failure.retryable || attempt === deadlines.length - 1 || (failure.code === "timeout" && !free))
                throw failure
        }
    }
}

export async function generatewebsite(req, res) {
    const editing = Boolean(req.params.id)
    const cost = editing ? 25 : 50
    const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : ""
    if (prompt.length < (editing ? 1 : 20) || prompt.length > 4000)
        return res.status(400).json({ message: "Check the length of your prompt." })
    if (req.user.credits < cost) return insufficient(res)
    const original = editing && await Website.findOne(owned(req))
    if (editing && !original) return missing(res)

    let result
    try {
        result = await generate(
            editing ? editPrompt(original.latestCode, prompt) : systemPrompt(prompt),
            editing ? original.latestCode : null
        )
    } catch (error) {
        const reason = failureMessages[error.code] || "Generation failed. Please try again."
        return res.status(502).json({ message: reason + " No credits were used.", code: error.code || "generation_failed" })
    }
    const message = typeof result.message === "string" && result.message.trim() ? result.message : "Website ready."
    const conversation = [{ role: "user", content: prompt }, { role: "ai", content: message }]
    // Commit the charge and the matching revision together.
    try {
        const saved = await mongoose.connection.transaction(async session => {
            const user = await User.findOneAndUpdate(
                { _id: req.user._id, credits: { $gte: cost } },
                { $inc: { credits: -cost } }, { new: true, session })
            if (!user) return null
            let site
            if (editing) {
                site = await Website.findOneAndUpdate({ ...owned(req), __v: original.__v }, {
                    $set: { latestCode: result.code }, $inc: { __v: 1 },
                    $push: { converstation: { $each: conversation } }
                }, { new: true, session })
                if (!site) throw new Error("STALE")
            } else {
                const title = prompt.slice(0, 50)
                const slug = (title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24) || "site") + "-" + crypto.randomBytes(8).toString("hex")
                site = await new Website({ user: user._id, title, slug, latestCode: result.code, converstation: conversation }).save({ session })
            }
            return { websiteId: site._id, credits: user.credits, site }
        })
        if (!saved) return insufficient(res)
        res.json(saved)
    } catch (error) {
        if (error.message === "STALE") return res.status(409).json({ message: "Site changed elsewhere. Reload before editing." })
        throw error
    }
}

export async function publish(req, res) {
    const deployed = req.method === "POST"
    const site = await Website.findOneAndUpdate(owned(req), [
        { $set: { deployed, publishedCode: deployed ? "$latestCode" : "$$REMOVE" } }
    ], { new: true, updatePipeline: true })
    if (!site) return missing(res)
    res.json({ deployed, slug: site.slug })
}

export async function publicSite(req, res) {
    const site = await Website.findOne({ slug: req.params.slug, deployed: true }, "publishedCode")
    if (!site?.publishedCode) return res.status(404).send("Website unavailable")
    res.set({
        "Cache-Control": "no-store",
        "Content-Security-Policy": "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src https: data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        "Referrer-Policy": "no-referrer"
    }).type("html").send(site.publishedCode)
}
