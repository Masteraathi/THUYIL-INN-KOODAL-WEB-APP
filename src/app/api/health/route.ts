import { NextResponse } from "next/server";
import { checkPgHealth } from "@/lib/pg";
import { ensureStoreLoaded, getSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureStoreLoaded();
  const db = await checkPgHealth();
  const snap = getSnapshot();
  return NextResponse.json(
    {
      ok: db.connected,
      service: "Thuyil Inn Koodal Server API",
      property: snap.hostel.name,
      database: db.engine,
      databaseConfigured: db.configured,
      databaseConnected: db.connected,
      error: db.error,
      totalBeds: snap.beds.length,
      timestamp: new Date().toISOString(),
    },
    { status: db.connected ? 200 : 503 }
  );
}
