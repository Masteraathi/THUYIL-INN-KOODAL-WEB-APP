/**
 * Sanitizes user-supplied strings before persistence or display.
 */
export function sanitizeText(value: unknown, maxLength = 200): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function sanitizePhone(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[^+\d\s-]/g, "").trim().slice(0, 20);
}

export function sanitizeEmail(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const cleaned = value.replace(/[<>"'\s]/g, "").toLowerCase().slice(0, 120);
  return cleaned.includes("@") ? cleaned : undefined;
}

export function sanitizeGovIdNumber(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9\s-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 32);
}

export function sanitizePinCode(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[^A-Za-z0-9]/g, "").slice(0, 10);
}

export function sanitizeDateIso(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : fallback;
}
