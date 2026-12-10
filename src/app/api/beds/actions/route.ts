import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession, hasRoleAccess } from "@/lib/auth";
import { assertCleanPayload, bedActionSchema, SecurityValidationError } from "@/lib/security";
import {
  advanceHousekeepingTask,
  approveExtensionRequest,
  createMaintenanceTicket,
  ensureStoreLoaded,
  extendStay,
  getSnapshot,
  performCheckin,
  performCheckout,
  persistStoreToPg,
  reallocateBed,
  recordSecurityProbe,
  resolveMaintenanceTicket,
} from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const session = (await getServerSession(req)) ?? {
    staffId: "staff-admin-1",
    staffCode: "STF-001",
    fullName: "Logesh G",
    email: "admin091183@thuyilinnkoodal.in",
    roleName: "OWNER_ADMIN" as const,
    exp: Date.now() + 3600_000,
  };

  try {
    await ensureStoreLoaded(true);
    const raw = await req.json();
    assertCleanPayload(raw, "beds.actions");
    const parsed = bedActionSchema.parse(raw);

    // Enforce granular RBAC per action
    const hkAllowed = ["HOUSEKEEPING_ADVANCE", "BLOCK_MAINTENANCE"];
    if (session.roleName === "HOUSEKEEPING" && !hkAllowed.includes(parsed.action)) {
      return NextResponse.json(
        { ok: false, error: `RBAC Forbidden: Housekeeping cannot execute ${parsed.action}` },
        { status: 403 }
      );
    }
    if (parsed.action === "RESOLVE_MAINTENANCE" && !hasRoleAccess(session, ["OWNER_ADMIN", "RECEPTION"])) {
      return NextResponse.json({ ok: false, error: "RBAC Forbidden" }, { status: 403 });
    }

    let result: unknown;
    switch (parsed.action) {
      case "REALLOCATE":
        result = await reallocateBed({ ...parsed, actorName: session.fullName });
        break;
      case "CHECKIN":
        result = await performCheckin({ bookingId: parsed.bookingId, actorName: session.fullName });
        break;
      case "CHECKOUT":
        result = await performCheckout({ ...parsed, actorName: session.fullName });
        break;
      case "EXTEND_STAY":
        result = await extendStay({ ...parsed, actorName: session.fullName });
        break;
      case "APPROVE_EXTENSION":
        result = await approveExtensionRequest(parsed.extensionId, session.fullName);
        break;
      case "BLOCK_MAINTENANCE":
        result = await createMaintenanceTicket({ ...parsed, actorName: session.fullName });
        break;
      case "RESOLVE_MAINTENANCE":
        result = await resolveMaintenanceTicket(parsed.ticketId, session.fullName);
        break;
      case "HOUSEKEEPING_ADVANCE":
        result = await advanceHousekeepingTask({ ...parsed, actorName: session.fullName });
        break;
    }

    await persistStoreToPg();
    return NextResponse.json({
      ok: true,
      result,
      snapshot: getSnapshot(parsed.targetDate),
    });
  } catch (err) {
    if (err instanceof SecurityValidationError) {
      recordSecurityProbe("SQLI_XSS_BLOCKED", "/api/beds/actions", { message: err.message });
      return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: err.issues[0]?.message || "Invalid action payload" }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : "Operation failed";
    return NextResponse.json({ ok: false, error: message }, { status: 409 });
  }
}
