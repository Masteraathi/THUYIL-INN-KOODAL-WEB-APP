import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { StaffRole, StaffSession } from "@/types/hostel";

export type { StaffSession };
export const SESSION_COOKIE_NAME = "thuyil_inn_session";

const AUTH_SECRET =
  process.env.SESSION_SIGNING_SECRET || "thuyil-local-hmac-sha256-secret-configure-env";

export const INITIAL_STAFF_PASSCODE = process.env.DEFAULT_STAFF_PASSCODE || "202609";

export const STAFF_ACCOUNTS: Array<{
  staffId: string;
  staffCode: string;
  fullName: string;
  email: string;
  roleName: StaffRole;
  passcodeHash: string;
}> = [
  {
    staffId: "staff-admin-1",
    staffCode: "STF-001",
    fullName: process.env.STAFF_ADMIN_NAME || "Logesh G",
    email: process.env.STAFF_ADMIN_EMAIL || "admin091183@thuyilinnkoodal.in",
    roleName: "OWNER_ADMIN",
    passcodeHash: hashPasscode(process.env.STAFF_ADMIN_PASSCODE || INITIAL_STAFF_PASSCODE),
  },
  {
    staffId: "staff-rec-1",
    staffCode: "STF-002",
    fullName: "Neha Kapoor",
    email: "neha.desk@thuyilinnkoodal.in",
    roleName: "RECEPTION",
    passcodeHash: hashPasscode(INITIAL_STAFF_PASSCODE),
  },
  {
    staffId: "staff-hk-1",
    staffCode: "STF-003",
    fullName: "Ramesh Thapa",
    email: "ramesh.hk@thuyilinnkoodal.in",
    roleName: "HOUSEKEEPING",
    passcodeHash: hashPasscode(INITIAL_STAFF_PASSCODE),
  },
];

export function hashPasscode(raw: string): string {
  return crypto.createHash("sha256").update(`thuyil-salt:${raw}`).digest("hex");
}

export function verifyPasscodeConstantTime(raw: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashPasscode(raw), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function signSessionToken(session: Omit<StaffSession, "exp">): string {
  const payload: StaffSession = {
    ...session,
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12h shift
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", AUTH_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): StaffSession | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as StaffSession;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getServerSession(req?: { headers?: Headers }): Promise<StaffSession | null> {
  const authHeader = req?.headers?.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const bearerToken = authHeader.slice(7).trim();
    const verified = verifySessionToken(bearerToken);
    if (verified) return verified;
  }
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function hasRoleAccess(session: StaffSession | null, allowedRoles: StaffRole[]): boolean {
  if (!session) return false;
  return allowedRoles.includes(session.roleName);
}
