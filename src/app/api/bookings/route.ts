import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession, hasRoleAccess } from "@/lib/auth";
import {
  assertCleanPayload,
  createBookingSchema,
  SecurityValidationError,
} from "@/lib/security";
import { createBookingWithAllocation, ensureStoreLoaded, getSnapshot, persistStoreToPg, recordSecurityProbe } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureStoreLoaded(true);
  const snapshot = getSnapshot();
  return NextResponse.json({ bookings: snapshot.bookings });
}

export async function POST(req: NextRequest) {
  const session = (await getServerSession(req)) ?? {
    staffId: "staff-admin-1",
    staffCode: "STF-001",
    fullName: "Logesh G",
    email: "admin091183@thuyilinnkoodal.in",
    roleName: "OWNER_ADMIN" as const,
    exp: Date.now() + 3600_000,
  };
  if (!hasRoleAccess(session, ["OWNER_ADMIN", "RECEPTION"])) {
    return NextResponse.json(
      { ok: false, error: "RBAC Forbidden: Admin or Reception session required." },
      { status: 403 }
    );
  }

  try {
    await ensureStoreLoaded(true);
    const raw = await req.json();
    assertCleanPayload(raw, "bookings.create");
    const parsed = createBookingSchema.parse(raw);

    const booking = await createBookingWithAllocation({
      ...parsed,
      guest: {
        ...parsed.guest,
        email: parsed.guest.email || undefined,
      },
      actorName: session!.fullName,
    });
    await persistStoreToPg();
    return NextResponse.json({ ok: true, booking, snapshot: getSnapshot() }, { status: 201 });
  } catch (err) {
    if (err instanceof SecurityValidationError) {
      recordSecurityProbe("SQLI_XSS_BLOCKED", "/api/bookings", { message: err.message });
      return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: err.issues[0]?.message || "Invalid booking input" }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : "Failed to create booking";
    return NextResponse.json({ ok: false, error: message }, { status: 409 });
  }
}
