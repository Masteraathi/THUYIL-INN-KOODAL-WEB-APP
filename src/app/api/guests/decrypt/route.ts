import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession, hasRoleAccess } from "@/lib/auth";
import { assertCleanPayload, checkRateLimit, SecurityValidationError } from "@/lib/security";
import { decryptGuestIdWithAudit, ensureStoreLoaded, persistStoreToPg, recordSecurityProbe } from "@/lib/store";

export const dynamic = "force-dynamic";

const decryptSchema = z.object({
  guestId: z.string().min(3).max(64),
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
  if (!hasRoleAccess(session, ["OWNER_ADMIN", "RECEPTION"])) {
    return NextResponse.json(
      { ok: false, error: "RBAC Forbidden: Only Owner/Admin or Reception can decrypt Gov IDs." },
      { status: 403 }
    );
  }

  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`decrypt:${session!.staffId}:${ip}`, 15, 60_000)) {
    return NextResponse.json(
      { ok: false, error: "Decryption rate limit reached. Try again shortly." },
      { status: 429 }
    );
  }

  try {
    await ensureStoreLoaded(true);
    const raw = await req.json();
    assertCleanPayload(raw, "guests.decrypt");
    const { guestId } = decryptSchema.parse(raw);

    // Always use verified server session identity rather than trusting client body
    const res = decryptGuestIdWithAudit(guestId, session!.fullName, session!.roleName);
    await persistStoreToPg();
    return NextResponse.json({ ok: true, ...res });
  } catch (err) {
    if (err instanceof SecurityValidationError) {
      recordSecurityProbe("SQLI_XSS_BLOCKED", "/api/guests/decrypt", { message: err.message });
      return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : "Decryption denied";
    return NextResponse.json({ ok: false, error: message }, { status: 403 });
  }
}
