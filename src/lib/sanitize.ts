export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function sanitizeHeaderValue(value: string, maxLength = 120): string {
  return value
    .replace(/[\r\n\t]+/g, " ")
    .replace(/["<>\\]/g, "")
    .trim()
    .slice(0, maxLength);
}
