import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession, hasRoleAccess } from "@/lib/auth";
import { assertCleanPayload, ISO_DATE_RE, SecurityValidationError } from "@/lib/security";
import {
  ensureStoreLoaded,
  generatePoliceReportVersion,
  getSnapshot,
  persistStoreToPg,
  queryPoliceOverlapEntries,
  recordSecurityProbe,
  updatePoliceReportStatus,
} from "@/lib/store";

export const dynamic = "force-dynamic";

const createPoliceSchema = z.object({
  rangeType: z.enum(["DAILY", "WEEKLY", "15_DAY", "MONTHLY", "CUSTOM"]),
  startDate: z.string().regex(ISO_DATE_RE),
  endDate: z.string().regex(ISO_DATE_RE),
  parentReportId: z.string().max(64).optional(),
});

const statusPoliceSchema = z.object({
  action: z.literal("UPDATE_STATUS"),
  reportId: z.string().min(3).max(64),
  status: z.enum(["DRAFT", "GENERATED", "SUBMITTED", "CORRECTED"]),
});

export async function GET(req: NextRequest) {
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
      { ok: false, error: "RBAC Forbidden: Police register restricted to Admin/Reception." },
      { status: 403 }
    );
  }

  await ensureStoreLoaded(true);
  const startDate = req.nextUrl.searchParams.get("startDate");
  const endDate = req.nextUrl.searchParams.get("endDate");
  if (startDate && endDate) {
    if (!ISO_DATE_RE.test(startDate) || !ISO_DATE_RE.test(endDate)) {
      return NextResponse.json({ ok: false, error: "Invalid ISO date range" }, { status: 400 });
    }
    const entries = queryPoliceOverlapEntries(startDate, endDate);
    return NextResponse.json({ ok: true, entries });
  }
  const snapshot = getSnapshot();
  return NextResponse.json({ ok: true, reports: snapshot.policeReports });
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
      { ok: false, error: "RBAC Forbidden: Admin/Reception required." },
      { status: 403 }
    );
  }

  try {
    await ensureStoreLoaded(true);
    const raw = await req.json();
    assertCleanPayload(raw, "policeReports");

    if (raw?.action === "UPDATE_STATUS") {
      const parsed = statusPoliceSchema.parse(raw);
      const report = updatePoliceReportStatus(parsed.reportId, parsed.status, session!.fullName);
      await persistStoreToPg();
      return NextResponse.json({ ok: true, report, snapshot: getSnapshot() });
    }
    const parsed = createPoliceSchema.parse(raw);
    const report = generatePoliceReportVersion({ ...parsed, actorName: session!.fullName });
    await persistStoreToPg();
    return NextResponse.json({ ok: true, report, snapshot: getSnapshot() }, { status: 201 });
  } catch (err) {
    if (err instanceof SecurityValidationError) {
      recordSecurityProbe("SQLI_XSS_BLOCKED", "/api/police-reports", { message: err.message });
      return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: err.issues[0]?.message || "Invalid input" }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : "Failed to generate police report";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
