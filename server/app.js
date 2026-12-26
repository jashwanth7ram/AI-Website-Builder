import express from "express"
import cookieParser from "cookie-parser"
import mongoose from "mongoose"
import { fileURLToPath } from "node:url"
import authRouter from "./Routes/auth.routes.js"
import userRouter from "./Routes/user.routes.js"
import websiteRouter from "./Routes/website.routes.js"
import { publicSite } from "./Controllers/website.controllers.js"

const app = express()
const dist = fileURLToPath(new URL("../client/dist/", import.meta.url))
app.disable("x-powered-by")
app.use(express.json({ limit: "32kb" }))
app.use(cookieParser())
app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store")
    if (req.method !== "GET" && req.headers["sec-fetch-site"] === "cross-site") return res.sendStatus(403)
    next()
})
app.use("/api/auth", authRouter)
app.use("/api/user", userRouter)
app.use("/api/website", websiteRouter)
app.use("/api", (req,res) => res.sendStatus(404))
app.get("/healthz", (req, res) => {
    const ready = mongoose.connection.readyState === 1
    res.set("Cache-Control", "no-store").status(ready ? 200 : 503).json({ status: ready ? "ok" : "unavailable" })
})
app.get("/s/:slug", publicSite)
app.use(express.static(dist))
app.get("/{*path}", (req, res) => res.sendFile(dist + "index.html"))
app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)
    console.error(error.name, req.method, req.path)
    res.status(error.status || 500).json({ message: "Request failed. Please try again." })
})
export default app
