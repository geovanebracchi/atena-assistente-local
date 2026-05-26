const secretPatterns = [
    /(?:authorization\s*:\s*bearer\s+)[^\s"']+/gi,
    /(?:api[_-]?key|secret|token|password|credential|client[_-]?secret)\s*[:=]\s*["']?[^"'\s]+/gi,
    /bot\d{6,}:[A-Za-z0-9_-]{20,}/g,
    /AIza[0-9A-Za-z_-]{20,}/g,
    /sk-[A-Za-z0-9_-]{20,}/g,
    /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
];

export function redactSensitiveContent(content: string): string {
    let redacted = content;
    for (const pattern of secretPatterns) {
        redacted = redacted.replace(pattern, "[REDACTED]");
    }
    return redacted;
}

export function summarizeToolObservation(content: string): string {
    const redacted = redactSensitiveContent(content);
    if (redacted.length <= 2000) {
        return redacted;
    }
    return `[Tool observation redacted: ${redacted.length} characters. Preview: ${redacted.slice(0, 500)}]`;
}
