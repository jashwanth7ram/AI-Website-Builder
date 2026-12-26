import extractJson from "./jsonremover.js"
import { GenerationError } from "../config/openrouter.js"

const MAX_HTML_BYTES = 1000000

function completeHtml(code) {
    return typeof code === "string" && Buffer.byteLength(code, "utf8") <= MAX_HTML_BYTES &&
        /^\s*(?:<!doctype\s+html[^>]*>\s*)?<html(?:\s[^>]*)?>[\s\S]*<\/html>\s*$/i.test(code)
}

export function editPrompt(original, prompt) {
    return [
        "Update the existing website. Return JSON only.",
        'For targeted changes, return {"message":"Brief description of the actual change","edits":[{"find":"exact snippet from current HTML","replace":"replacement snippet"}]}.',
        "Make the smallest changes needed. Every find must match exactly once in the current HTML, including whitespace; add surrounding context to make it unique. If there are several edits, apply them in the listed order. Do not include unchanged portions of the website.",
        'Only if a patch is impractical for a large restructuring, return {"message":"Brief description","code":"complete updated HTML document"}.',
        "Preserve unrelated design, navigation, and existing functionality. Only describe changes actually made.",
        "\nCURRENT HTML:\n" + original,
        "\nREQUESTED CHANGE:\n" + prompt
    ].join("\n")
}

function parseResult(content) {
    const text = content.trim().replace(/^\x60\x60\x60(?:json)?\s*/i, "").replace(/\s*\x60\x60\x60$/, "")
    try {
        return JSON.parse(text)
    } catch {
        return null
    }
}

// Apply only exact, unambiguous edits; never guess which part the AI meant.
function applyEdits(original, edits) {
    if (!Array.isArray(edits) || !edits.length || edits.length > 50)
        throw new GenerationError("invalid_patch", null, true)
    let code = original
    for (const edit of edits) {
        const { find, replace } = edit || {}
        if (typeof find !== "string" || !find.length || typeof replace !== "string" || find === replace)
            throw new GenerationError("invalid_patch", null, true)
        const start = code.indexOf(find)
        if (start === -1 || start !== code.lastIndexOf(find))
            throw new GenerationError("invalid_patch", null, true)
        code = code.slice(0, start) + replace + code.slice(start + find.length)
        if (Buffer.byteLength(code, "utf8") > MAX_HTML_BYTES)
            throw new GenerationError("invalid_patch", null, true)
    }
    return code
}

export function websiteResult(content, original = null) {
    const parsed = parseResult(content)
    const result = parsed && typeof parsed === "object" ? parsed
        : original === null ? extractJson(content) : null

    if (!result) throw new GenerationError("invalid_response", null, true)
    const isPatch = original !== null && Object.hasOwn(result, "edits")
    const code = isPatch ? applyEdits(original, result.edits) : result.code
    if (!completeHtml(code)) throw new GenerationError(isPatch ? "invalid_patch" : "incomplete_html", null, true)
    if (original !== null && code.trim() === original.trim())
        throw new GenerationError("unchanged_website", null, true)

    return { code, message: result.message, strategy: isPatch ? "patch" : "full" }
}
