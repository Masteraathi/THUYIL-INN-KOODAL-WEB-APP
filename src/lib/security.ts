import { z } from "zod";

// Strict regex patterns to block injection & malformed identifiers
export const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const BED_CODE_RE = /^C[12]-[UL][1-4]$/;
export const BOOKING_REF_RE = /^[A-Za-z0-9_-]{3,48}$/;
export const MOBILE_RE = /^\+?[0-9\s-]{8,20}$/;

const SQLI_XSS_PATTERNS: RegExp[] = [
  /(\b(union|select|insert|update|delete|drop|alter|truncate|exec|execute)\b\s+.*?\b(from|into|table|database|where)\b)/i,
  /(--|\/\*|\*\/|;\s*(drop|delete|insert|update|select|exec)\b)/i,
  /(['"]\s*(or|and)\s+['"]?\w+['"]?\s*=\s*['"]?\w+)/i,
  /<\s*script\b[^>]*>|<\/\s*script\s*>|javascript\s*:|on\w+\s*=/i,
];

export function detectMaliciousInput(value: string): string | null {
  for (const re of SQLI_XSS_PATTERNS) {
    if (re.test(value)) {
      return `Blocked potentially unsafe input pattern (${re.source.slice(0, 24)}...)`;
    }
  }
  return null;
}

/**
 * Recursively scans any parsed JSON payload for SQL injection or XSS vectors.
 */
export function assertCleanPayload(payload: unknown, path = "body"): void {
  if (typeof payload === "string") {
    const threat = detectMaliciousInput(payload);
    if (threat) {
      throw new SecurityValidationError(`Security violation at ${path}: ${threat}`);
    }
    return;
  }
  if (Array.isArray(payload)) {
    payload.forEach((item, idx) => assertCleanPayload(item, `${path}[${idx}]`));
    return;
  }
  if (payload && typeof payload === "object") {
    for (const [k, v] of Object.entries(payload)) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") {
        throw new SecurityValidationError(`Prototype pollution key blocked at ${path}.${k}`);
      }
      assertCleanPayload(v, `${path}.${k}`);
    }
  }
}

export function sanitizeText(value: string, maxLen = 240): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, maxLen);
}

export class SecurityValidationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "SecurityValidationError";
    this.statusCode = statusCode;
  }
}

// Sliding window in-memory rate limiter
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests = 40, windowMs = 60_000): boolean {
  const now = Date.now();
  const list = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (list.length >= maxRequests) {
    rateBuckets.set(key, list);
    return false;
  }
  list.push(now);
  rateBuckets.set(key, list);
  return true;
}

// Zod Schemas for all API endpoints
export const createBookingSchema = z
  .object({
    source: z.enum([
      "MakeMyTrip",
      "Goibibo",
      "Google/Direct",
      "Website",
      "WhatsApp",
      "Phone",
      "Walk-in",
      "Repeat",
    ]),
    otaReference: z.string().max(64).optional(),
    checkInDate: z.string().regex(ISO_DATE_RE, "Invalid checkInDate (YYYY-MM-DD)"),
    checkOutDate: z.string().regex(ISO_DATE_RE, "Invalid checkOutDate (YYYY-MM-DD)"),
    bedCodes: z.array(z.string().regex(BED_CODE_RE, "Invalid bed code")).min(1).max(16),
    guest: z.object({
      fullName: z.string().min(2).max(120),
      gender: z.enum(["MALE", "FEMALE", "OTHER"]),
      mobile: z.string().regex(MOBILE_RE, "Invalid mobile format"),
      email: z.string().email().optional().or(z.literal("")),
      addressLine: z.string().min(2).max(200),
      city: z.string().min(2).max(80),
      district: z.string().min(2).max(80),
      state: z.string().min(2).max(80),
      pinCode: z.string().min(4).max(12),
      idType: z.enum(["AADHAAR", "PASSPORT", "VOTER_ID", "DRIVING_LICENSE"]),
      idNumber: z.string().min(4).max(40),
      nationality: z.string().max(64).optional(),
    }),
    advanceAmount: z.number().min(0).max(500000).optional(),
    paymentMode: z
      .enum(["Cash", "UPI", "Bank Transfer", "Payment Gateway", "OTA Prepaid", "OTA Pay-at-Property"])
      .optional(),
    immediateCheckin: z.boolean().optional(),
    otaCollectionMode: z.enum(["OTA_PREPAID", "PAY_AT_PROPERTY"]).optional(),
    notes: z.string().max(400).optional(),
  })
  .strict();

export const bedActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("REALLOCATE"),
    bookingId: z.string().min(3).max(64),
    fromBedCode: z.string().regex(BED_CODE_RE),
    toBedCode: z.string().regex(BED_CODE_RE),
    reason: z.string().max(240).default("Desk Reallocation"),
    targetDate: z.string().regex(ISO_DATE_RE).optional(),
  }),
  z.object({
    action: z.literal("CHECKIN"),
    bookingId: z.string().min(3).max(64),
    targetDate: z.string().regex(ISO_DATE_RE).optional(),
  }),
  z.object({
    action: z.literal("CHECKOUT"),
    bookingId: z.string().min(3).max(64),
    settleBalanceMode: z
      .enum(["Cash", "UPI", "Bank Transfer", "Payment Gateway", "OTA Prepaid", "OTA Pay-at-Property"])
      .optional(),
    extraDamageOrFee: z.number().min(0).max(100000).optional(),
    targetDate: z.string().regex(ISO_DATE_RE).optional(),
  }),
  z.object({
    action: z.literal("EXTEND_STAY"),
    bookingId: z.string().min(3).max(64),
    requestedEndDate: z.string().regex(ISO_DATE_RE),
    alternativeBedCode: z.string().regex(BED_CODE_RE).optional(),
    approveImmediately: z.boolean().optional(),
    actorName: z.string().max(120).optional(),
    targetDate: z.string().regex(ISO_DATE_RE).optional(),
  }),
  z.object({
    action: z.literal("APPROVE_EXTENSION"),
    extensionId: z.string().min(3).max(64),
    targetDate: z.string().regex(ISO_DATE_RE).optional(),
  }),
  z.object({
    action: z.literal("BLOCK_MAINTENANCE"),
    bedCode: z.string().regex(BED_CODE_RE),
    category: z.enum(["Bed damage", "Mattress", "Electrical", "AC/Fan", "Plumbing", "Locks"]),
    severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
    description: z.string().min(2).max(300),
    blocksBed: z.boolean().optional(),
    targetDate: z.string().regex(ISO_DATE_RE).optional(),
  }),
  z.object({
    action: z.literal("RESOLVE_MAINTENANCE"),
    ticketId: z.string().min(3).max(64),
    targetDate: z.string().regex(ISO_DATE_RE).optional(),
  }),
  z.object({
    action: z.literal("HOUSEKEEPING_ADVANCE"),
    taskId: z.string().min(3).max(64),
    nextStatus: z.enum([
      "CLEANING_PENDING",
      "CLEANING_IN_PROGRESS",
      "INSPECTION_PENDING",
      "CLEAN_READY",
    ]),
    targetDate: z.string().regex(ISO_DATE_RE).optional(),
  }),
]);

export const selfCheckinSchema = z.object({
  bookingCodeOrRef: z.string().regex(BOOKING_REF_RE, "Invalid booking reference"),
  fullName: z.string().min(2).max(120),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  mobile: z.string().regex(MOBILE_RE),
  email: z.string().email().optional().or(z.literal("")),
  addressLine: z.string().min(2).max(200),
  city: z.string().min(2).max(80),
  district: z.string().min(2).max(80),
  stateName: z.string().min(2).max(80),
  pinCode: z.string().min(4).max(12),
  emergencyName: z.string().max(120).optional(),
  emergencyPhone: z.string().max(24).optional(),
  idType: z.enum(["AADHAAR", "PASSPORT", "VOTER_ID", "DRIVING_LICENSE"]),
  idNumber: z.string().min(4).max(40),
  documentFileName: z.string().max(120).optional(),
  digitalSignature: z.string().min(2).max(120),
  rulesAccepted: z.literal(true),
});

export const paymentActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("RECORD_PAYMENT"),
    bookingId: z.string().min(3).max(64),
    amount: z.number().positive().max(500000),
    paymentType: z.enum(["ADVANCE", "BALANCE", "EXTENSION", "SUPPLEMENTARY"]),
    paymentMode: z.enum([
      "Cash",
      "UPI",
      "Bank Transfer",
      "Payment Gateway",
      "OTA Prepaid",
      "OTA Pay-at-Property",
    ]),
    referenceNumber: z.string().max(80).optional(),
  }),
  z.object({
    action: z.literal("VOID_RECEIPT"),
    receiptId: z.string().min(3).max(64),
    reason: z.string().min(3).max(200),
  }),
  z.object({
    action: z.literal("ISSUE_CREDIT_NOTE"),
    invoiceId: z.string().min(3).max(64),
    amount: z.number().positive().max(500000),
    reason: z.string().min(3).max(200),
    refundMode: z.enum(["UPI", "Cash", "Bank Transfer"]),
  }),
  z.object({
    action: z.literal("ADD_EXPENSE"),
    category: z.string().min(2).max(80),
    description: z.string().min(2).max(200),
    amount: z.number().positive().max(500000),
    paymentMode: z.enum(["Cash", "UPI", "Bank Transfer"]),
  }),
]);
