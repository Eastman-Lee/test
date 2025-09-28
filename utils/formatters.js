export function safeParseJSON(txt) {
  try { return JSON.parse(txt); } catch { return null; }
}
