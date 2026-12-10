import crypto from "node:crypto";

const RAW_SECRET = process.env.GOV_ID_ENCRYPTION_KEY || "thuyil-local-aes-256-gcm-key-configure-env";
const KEY = crypto.createHash("sha256").update(RAW_SECRET).digest();

export function encryptGovId(plainText: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptGovId(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 3) return payload;
  const [ivHex, tagHex, dataHex] = parts;
  const decipher = crypto.createDecipheriv("aes-256-gcm", KEY, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function maskGovId(idType: string, plainText: string): string {
  const cleaned = plainText.replace(/\s+/g, "");
  const tail = cleaned.slice(-4);
  if (idType === "AADHAAR") {
    return `XXXX-XXXX-${tail}`;
  }
  if (idType === "PASSPORT") {
    return `${cleaned.slice(0, 2)}XXXX${tail}`;
  }
  return `XXXX-${tail}`;
}
