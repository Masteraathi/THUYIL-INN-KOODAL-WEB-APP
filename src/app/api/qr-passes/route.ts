import { NextRequest, NextResponse } from "next/server";
import {
  confirmQrPassAction,
  ensureStoreLoaded,
  generateOneTimeQrPass,
  getQrPassByToken,
  getSnapshot,
  persistStoreToPg,
} from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await ensureStoreLoaded(true);
  const token = req.nextUrl.searchParams.get("token")?.trim();
  if (token) {
    const found = getQrPassByToken(token);
    if (!found) {
      return NextResponse.json({ ok: false, error: "QR link is invalid or expired" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, ...found });
  }

  const snap = getSnapshot();
  return NextResponse.json({ ok: true, qrPasses: snap.qrPasses });
}

export async function POST(req: NextRequest) {
  try {
    await ensureStoreLoaded(true);
    const body = await req.json();
    if (body.action === "GENERATE") {
      const pass = generateOneTimeQrPass({
        bookingId: body.bookingId,
        purpose: body.purpose,
        actorName: body.actorName,
      });
      await persistStoreToPg();
      return NextResponse.json({ ok: true, pass, snapshot: getSnapshot() }, { status: 201 });
    }

    if (body.action === "CONFIRM") {
      const result = await confirmQrPassAction({
        token: body.token,
        settleBalanceMode: body.settleBalanceMode,
      });
      await persistStoreToPg();
      return NextResponse.json({ ok: true, ...result });
    }

    return NextResponse.json({ ok: false, error: "Invalid QR pass action" }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "QR operation failed";
    const status = message.includes("already verified") ? 410 : 400;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
