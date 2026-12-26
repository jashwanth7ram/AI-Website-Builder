export class GenerationError extends Error {
    constructor(code, providerStatus = null, retryable = false) {
        super(code)
        this.name = "GenerationError"
        this.code = code
        this.providerStatus = providerStatus
        this.retryable = retryable
    }
}

function providerError(status, headers) {
    if (status === 401 || status === 403) return new GenerationError("authorization", status)
    if (status === 402) return new GenerationError("provider_balance", status)
    if (status === 429) return new GenerationError("rate_limit", status)
    if (status === 400 || status === 413) return new GenerationError("request_rejected", status)
    const canRetry = [404, 500, 502, 503, 504].includes(status) &&
        !headers.has("Retry-After") && headers.get("X-Should-Retry") !== "false"
    return new GenerationError("provider_unavailable", status, canRetry)
}

export default async function generateResponse(prompt, { model, signal, editing = false } = {}) {
    let response
    try {
        response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            signal: signal ?? AbortSignal.timeout(120000),
            headers: {
                Authorization: "Bearer " + process.env.OPENROUTER_API,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: model || process.env.OPENROUTER_MODEL || "openrouter/free",
                response_format: { type: "json_object" },
                reasoning: { effort: "low" },
                messages: [
                    { role: "system", content: editing
                        ? "Return only valid JSON matching the requested edits or full HTML format. Match source snippets exactly and escape JSON string values correctly."
                        : "Return only valid JSON with a short message and code containing a complete standalone HTML document. Escape the HTML string correctly and never truncate the document." },
                    { role: "user", content: prompt }
                ]
            })
        })
    } catch (error) {
        if (error.name === "TimeoutError" || error.name === "AbortError")
            throw new GenerationError("timeout", null, true)
        throw new GenerationError("network", null, true)
    }
    if (!response.ok) throw providerError(response.status, response.headers)

    let data
    try {
        data = await response.json()
    } catch (error) {
        if (error.name === "TimeoutError" || error.name === "AbortError")
            throw new GenerationError("timeout", null, true)
        throw new GenerationError("invalid_response", null, true)
    }
    // OpenRouter can return an error inside a successful HTTP response.
    if (data.error) {
        throw providerError(Number(data.error.code) || 502, response.headers)
    }
    const choice = data.choices?.[0]
    if (choice?.finish_reason === "length") throw new GenerationError("incomplete_html", null, true)
    if (choice?.finish_reason === "content_filter") throw new GenerationError("request_rejected")
    if (typeof choice?.message?.content !== "string" || !choice.message.content.trim())
        throw new GenerationError("invalid_response", null, true)
    return choice.message.content
}
