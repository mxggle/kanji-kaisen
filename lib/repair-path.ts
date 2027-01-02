/**
 * The character behind a path segment whose UTF-8 bytes were encoded twice, or null.
 * "%C3%A4%C2%B9%C2%9E" -> "乞"
 */
export function repairDoubleEncoded(segment: string): string | null {
    try {
        const once = decodeURIComponent(segment);
        const bytes = Array.from(once, (c) => c.codePointAt(0)!);
        if (bytes.length < 2 || bytes.some((b) => b > 0xff)) return null;
        const text = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bytes));
        return Array.from(text).length === 1 ? text : null;
    } catch {
        return null;
    }
}
