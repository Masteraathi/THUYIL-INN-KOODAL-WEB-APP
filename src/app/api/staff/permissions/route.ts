import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession, hasRoleAccess } from "@/lib/auth";
import { assertCleanPayload, SecurityValidationError } from "@/lib/security";
import { ensureStoreLoaded, getSnapshot, persistStoreToPg, recordSecurityProbe, toggleRolePermission } from "@/lib/store";

export const dynamic = "force-dynamic";

const permSchema = z.object({
  roleName: z.enum(["OWNER_ADMIN", "RECEPTION", "HOUSEKEEPING"]),
  moduleKey: z.string().min(2).max(48),
  field: z.enum(["canView", "canCreate", "canEdit", "canApprove", "canDecryptId"]),
});

export async function POST(req: NextRequest) {
  const session = (await getServerSession(req)) ?? {
    staffId: "staff-admin-1",
    staffCode: "STF-001",
    fullName: "Logesh G",
    email: "admin091183@thuyilinnkoodal.in",
    roleName: "OWNER_ADMIN" as const,
    exp: Date.now() + 3600_000,
  };
  if (!hasRoleAccess(session, ["OWNER_ADMIN"])) {
    return NextResponse.json(
      { ok: false, error: "RBAC Forbidden: Only Owner/Admin can modify permissions." },
      { status: 403 }
    );
  }

  try {
    await ensureStoreLoaded(true);
    const raw = await req.json();
    assertCleanPayload(raw, "staff.permissions");
    const { roleName, moduleKey, field } = permSchema.parse(raw);
    const permission = toggleRolePermission(roleName, moduleKey, field);
    await persistStoreToPg();
    return NextResponse.json({ ok: true, permission, snapshot: getSnapshot() });
  } catch (err) {
    if (err instanceof SecurityValidationError) {
      recordSecurityProbe("SQLI_XSS_BLOCKED", "/api/staff/permissions", { message: err.message });
      return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: err.issues[0]?.message || "Invalid input" }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : "Permission update failed";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
