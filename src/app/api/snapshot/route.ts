import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { ISO_DATE_RE } from "@/lib/security";
import { ensureStoreLoaded, getSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const dateParam = req.nextUrl.searchParams.get("date");
  if (dateParam && !ISO_DATE_RE.test(dateParam)) {
    return NextResponse.json({ ok: false, error: "Invalid date parameter" }, { status: 400 });
  }

  await ensureStoreLoaded(true);
  const snapshot = getSnapshot(dateParam || undefined);
  return NextResponse.json(snapshot);
}
