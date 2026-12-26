const stripFences = (text) =>
    String(text)
        .replace(/```(?:json|html)?/gi, "")
        .replace(/```/g, "")
        .trim()

const extractHtmlDocument = (text) => {
    const doctype = text.search(/<!DOCTYPE html>/i)
    const htmlTag = text.search(/<html[\s>]/i)
    const start = doctype !== -1 ? doctype : htmlTag
    const end = text.toLowerCase().lastIndexOf("</html>")
    if (start === -1 || end === -1 || end <= start) return null
    return text.slice(start, end + "</html>".length).trim()
}

const tryParse = (value) => {
    try {
        return JSON.parse(value)
    } catch {
        return null
    }
}

const salvageFromBrokenJson = (text) => {
    const html = extractHtmlDocument(text)
    if (html) {
        const messageMatch = text.match(/"message"\s*:\s*"((?:\\.|[^"\\])*)"/)
        return {
            message: messageMatch ? messageMatch[1] : "Website generated",
            code: html,
        }
    }
    return null
}

const extractJson = (text) => {
    if (!text) return null

    const cleaned = stripFences(text)

    const direct = tryParse(cleaned)
    if (direct?.code) return direct

    const firstBrace = cleaned.indexOf("{")
    const lastBrace = cleaned.lastIndexOf("}")
    if (firstBrace !== -1 && lastBrace > firstBrace) {
        const jsonString = cleaned.slice(firstBrace, lastBrace + 1)
        const parsed = tryParse(jsonString)
        if (parsed?.code) return parsed

        const salvaged = salvageFromBrokenJson(jsonString)
        if (salvaged) return salvaged
    }

    const html = extractHtmlDocument(cleaned)
    if (html) {
        return { message: "Website generated", code: html }
    }

    return null
}

export default extractJson
