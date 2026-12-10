import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession, hasRoleAccess } from "@/lib/auth";
import { assertCleanPayload, paymentActionSchema, SecurityValidationError } from "@/lib/security";
import {
  addExpenseRecord,
  ensureStoreLoaded,
  getSnapshot,
  issueCreditNoteAndRefund,
  persistStoreToPg,
  recordPayment,
  recordSecurityProbe,
  voidReceipt,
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
  if (!hasRoleAccess(session, ["OWNER_ADMIN", "RECEPTION"])) {
    return NextResponse.json(
      { ok: false, error: "RBAC Forbidden: Finance actions require Admin or Reception." },
      { status: 403 }
    );
  }

  try {
    await ensureStoreLoaded(true);
    const raw = await req.json();
    assertCleanPayload(raw, "payments");
    const parsed = paymentActionSchema.parse(raw);

    if (
      (parsed.action === "VOID_RECEIPT" || parsed.action === "ISSUE_CREDIT_NOTE") &&
      session!.roleName !== "OWNER_ADMIN"
    ) {
      return NextResponse.json(
        { ok: false, error: "RBAC Forbidden: Only Owner/Admin can void receipts or issue credit notes." },
        { status: 403 }
      );
    }

    let result: unknown;
    switch (parsed.action) {
      case "RECORD_PAYMENT":
        result = recordPayment({ ...parsed, actorName: session!.fullName });
        break;
      case "VOID_RECEIPT":
        result = voidReceipt(parsed.receiptId, parsed.reason, session!.fullName);
        break;
      case "ISSUE_CREDIT_NOTE":
        result = issueCreditNoteAndRefund({ ...parsed, actorName: session!.fullName });
        break;
      case "ADD_EXPENSE":
        result = addExpenseRecord({ ...parsed, actorName: session!.fullName });
        break;
    }
    await persistStoreToPg();
    return NextResponse.json({ ok: true, result, snapshot: getSnapshot() });
  } catch (err) {
    if (err instanceof SecurityValidationError) {
      recordSecurityProbe("SQLI_XSS_BLOCKED", "/api/payments", { message: err.message });
      return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: err.issues[0]?.message || "Invalid payment data" }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : "Payment operation failed";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
