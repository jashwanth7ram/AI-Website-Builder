import jwt from "jsonwebtoken"
import User from "../models/user.model.js"
import { generatetoken } from "../config/token.js"

const project = "aiwebsitebuilder-8990b"
const cookie = { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production" }
let certificates = {}
let expires = 0

async function verifyGoogleLogin(token) {
    if (typeof token !== "string") return null
    const kid = jwt.decode(token, { complete: true })?.header?.kid
    if (!kid || typeof kid !== "string") return null
    if (Date.now() >= expires) {
        const response = await fetch("https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com", { signal: AbortSignal.timeout(10000) })
        if (!response.ok) throw new Error("Signing keys unavailable")
        certificates = await response.json()
        const age = response.headers.get("cache-control")?.match(/max-age=(\d+)/)?.[1]
        expires = Date.now() + Number(age || 300) * 1000
    }
    if (!Object.hasOwn(certificates, kid)) return null
    try {
        const claims = jwt.verify(token, certificates[kid], {
            algorithms: ["RS256"], audience: project, issuer: "https://securetoken.google.com/" + project
        })
        if (claims.firebase?.sign_in_provider !== "google.com" || !claims.email_verified ||
            !claims.sub || !claims.email || !claims.exp || !(claims.iat <= Date.now()/1000)) return null
        return claims
    } catch {
        return null
    }
}

export async function googleAuth(req, res) {
    const profile = await verifyGoogleLogin(req.body?.idToken)
    if (!profile) return res.status(401).json({ message: "Please sign in with Google again." })
    const { email, name, picture } = profile
    const user = await User.findOneAndUpdate({ email }, {
        $setOnInsert: { name: name || email, avatar: { url: picture || "" } }
    }, { upsert: true, new: true })
    res.cookie("token", generatetoken(user._id), { ...cookie, maxAge: 86400000 })
    res.json(user)
}

export function logout(req, res) {
    res.clearCookie("token", cookie)
    res.sendStatus(204)
}
