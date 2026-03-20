export function sanitizeText(input: string): string {
  return input.replace(/\s+/g, " ").trim();
}

export function truncateForFactCheck(input: string, maxLength = 300): string {
  return sanitizeText(input).slice(0, maxLength);
}
