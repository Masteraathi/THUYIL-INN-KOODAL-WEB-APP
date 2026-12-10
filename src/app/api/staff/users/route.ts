import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession, hasRoleAccess } from "@/lib/auth";
import { assertCleanPayload, SecurityValidationError } from "@/lib/security";
import {
  createStaffUserAccount,
  ensureStoreLoaded,
  getSnapshot,
  persistStoreToPg,
  recordSecurityProbe,
  updateStaffUserAccount,
  verifyAdminCredentials,
} from "@/lib/store";

export const dynamic = "force-dynamic";

const verifySchema = z.object({
  action: z.literal("VERIFY_ADMIN"),
  adminEmail: z.string().email(),
  adminPasscode: z.string().min(4).max(32),
});

const updateSchema = z.object({
  action: z.literal("UPDATE_USER"),
  adminEmail: z.string().email(),
  adminPasscode: z.string().min(4).max(32),
  userId: z.string().min(3),
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().min(6).max(24),
  roleName: z.enum(["OWNER_ADMIN", "RECEPTION", "HOUSEKEEPING"]),
  isActive: z.boolean(),
  newPasscode: z.string().max(32).optional(),
});

const createSchema = z.object({
  action: z.literal("CREATE_USER"),
  adminEmail: z.string().email(),
  adminPasscode: z.string().min(4).max(32),
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().min(6).max(24),
  roleName: z.enum(["OWNER_ADMIN", "RECEPTION", "HOUSEKEEPING"]),
  passcode: z.string().min(4).max(32),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession(req);
  if (!hasRoleAccess(session, ["OWNER_ADMIN"])) {
    return NextResponse.json(
      { ok: false, error: "Admin Only: Owner/Admin credentials required." },
      { status: session ? 403 : 401 }
    );
  }

  try {
    await ensureStoreLoaded(true);
    const raw = await req.json();
    assertCleanPayload(raw, "staff.users");

    if (raw?.action === "VERIFY_ADMIN") {
      const parsed = verifySchema.parse(raw);
      const admin = verifyAdminCredentials(parsed.adminEmail, parsed.adminPasscode);
      await persistStoreToPg();
      return NextResponse.json({ ok: true, verified: true, adminName: admin.fullName });
    }

    if (raw?.action === "UPDATE_USER") {
      const parsed = updateSchema.parse(raw);
      const user = updateStaffUserAccount(parsed);
      await persistStoreToPg();
      return NextResponse.json({ ok: true, user, snapshot: getSnapshot() });
    }

    if (raw?.action === "CREATE_USER") {
      const parsed = createSchema.parse(raw);
      const user = createStaffUserAccount(parsed);
      await persistStoreToPg();
      return NextResponse.json({ ok: true, user, snapshot: getSnapshot() }, { status: 201 });
    }

    return NextResponse.json({ ok: false, error: "Invalid staff user action" }, { status: 400 });
  } catch (err) {
    if (err instanceof SecurityValidationError) {
      recordSecurityProbe("SQLI_XSS_BLOCKED", "/api/staff/users", { message: err.message });
      return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { ok: false, error: err.issues[0]?.message || "Invalid staff payload" },
        { status: 400 }
      );
    }
    const message = err instanceof Error ? err.message : "Operation failed";
    return NextResponse.json({ ok: false, error: message }, { status: 403 });
  }
}
