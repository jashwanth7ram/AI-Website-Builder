import "dotenv/config"
import connectDB from "./config/db.js"
import app from "./app.js"

for (const key of ["JWT_SECRET", "MONGODB_URL", "OPENROUTER_API"]) {
    if (!process.env[key]) throw new Error("Missing " + key)
}
try {
    await connectDB()
    const port = Number(process.env.PORT || 8000)
    app.listen(port, () => console.log("GenWeb listening on port", port))
} catch (error) {
    console.error("MongoDB connection failed", error.name, error.code)
    process.exit(1)
}
