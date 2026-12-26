export default async function generateResponse(prompt) {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        signal: AbortSignal.timeout(120000),
        headers: {
            Authorization: "Bearer " + process.env.OPENROUTER_API,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            model: process.env.OPENROUTER_MODEL || "openrouter/free",
            messages: [
                { role: "system", content: "Return only JSON with a short message and code containing a complete standalone HTML document." },
                { role: "user", content: prompt }
            ]
        })
    })
    if (!response.ok) throw new Error("Model unavailable")
    return (await response.json()).choices?.[0]?.message?.content
}
