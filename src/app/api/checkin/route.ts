import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  assertCleanPayload,
  BOOKING_REF_RE,
  checkRateLimit,
  SecurityValidationError,
  selfCheckinSchema,
} from "@/lib/security";
import { ensureStoreLoaded, extendStay, getSnapshot, persistStoreToPg, recordSecurityProbe, submitSelfCheckin } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`checkin-get:${ip}`, 40, 60_000)) {
    return NextResponse.json({ ok: false, error: "Rate limit exceeded" }, { status: 429 });
  }

  const ref = req.nextUrl.searchParams.get("ref")?.trim();
  if (!ref || !BOOKING_REF_RE.test(ref)) {
    return NextResponse.json(
      { ok: false, error: "Provide a valid Booking ID or OTA reference (alphanumeric)" },
      { status: 400 }
    );
  }

  try {
    assertCleanPayload(ref, "checkin.ref");
  } catch (err) {
    recordSecurityProbe("SQLI_XSS_BLOCKED", "/api/checkin", { ref });
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Blocked input" },
      { status: 400 }
    );
  }

  await ensureStoreLoaded(true);
  const snap = getSnapshot();
  const booking = snap.bookings.find(
    (b) =>
      b.bookingCode.toLowerCase() === ref.toLowerCase() ||
      (b.otaReference && b.otaReference.toLowerCase() === ref.toLowerCase()) ||
      b.selfCheckinToken.toLowerCase() === ref.toLowerCase()
  );
  if (!booking) {
    return NextResponse.json({ ok: false, error: "Booking not found" }, { status: 404 });
  }

  const guest = snap.guests.find((g) => g.id === booking.primaryGuestId);
  const allocations = snap.allocations.filter(
    (a) => a.bookingId === booking.id && (a.allocationState === "RESERVED" || a.allocationState === "ACTIVE")
  );
  const assignedBeds = allocations
    .map((a) => snap.beds.find((bs) => bs.bed.id === a.bedId))
    .filter(Boolean)
    .map((bs) => ({
      bed: bs!.bed,
      visualStatus: bs!.visualStatus,
      transferHistory: [],
      extensionHistory: [],
    }));
  const receipts = snap.receipts.filter((r) => r.bookingId === booking.id);
  const invoices = snap.invoices.filter((i) => i.bookingId === booking.id);

  return NextResponse.json({
    ok: true,
    hostel: {
      name: snap.hostel.name,
      legalName: snap.hostel.legalName,
      gstin: snap.hostel.gstin,
      pan: snap.hostel.pan,
      address: snap.hostel.address,
      city: snap.hostel.city,
      state: snap.hostel.state,
      pinCode: snap.hostel.pinCode,
      phone: snap.hostel.phone,
    },
    booking,
    guest: guest
      ? {
          id: guest.id,
          fullName: guest.fullName,
          gender: guest.gender,
          mobile: guest.mobile,
          email: guest.email,
          addressLine: guest.addressLine,
          city: guest.city,
          district: guest.district,
          state: guest.state,
          pinCode: guest.pinCode,
          emergencyName: guest.emergencyName,
          emergencyPhone: guest.emergencyPhone,
          idType: guest.idType,
          idNumberMasked: guest.idNumberMasked,
          verificationStatus: guest.verificationStatus,
        }
      : undefined,
    assignedBeds,
    receipts,
    invoices,
  });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`checkin-post:${ip}`, 25, 60_000)) {
    return NextResponse.json({ ok: false, error: "Rate limit exceeded" }, { status: 429 });
  }

  try {
    await ensureStoreLoaded(true);
    const raw = await req.json();
    assertCleanPayload(raw, "checkin.submit");

    // Allow customer in-stay +1 night extension request via scoped guest endpoint
    if (raw?.action === "GUEST_EXTEND_STAY") {
      const extSchema = z.object({
        action: z.literal("GUEST_EXTEND_STAY"),
        bookingId: z.string().min(3).max(64),
        requestedEndDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      });
      const extParsed = extSchema.parse(raw);
      const res = await extendStay({
        bookingId: extParsed.bookingId,
        requestedEndDate: extParsed.requestedEndDate,
        approveImmediately: true,
        actorName: "Guest Self-Portal",
      });
      await persistStoreToPg();
      return NextResponse.json({ ok: true, result: res });
    }

    const parsed = selfCheckinSchema.parse(raw);
    const booking = submitSelfCheckin({
      ...parsed,
      email: parsed.email || undefined,
    });
    await persistStoreToPg();
    return NextResponse.json({ ok: true, booking });
  } catch (err) {
    if (err instanceof SecurityValidationError) {
      recordSecurityProbe("SQLI_XSS_BLOCKED", "/api/checkin", { message: err.message });
      return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: err.issues[0]?.message || "Invalid input" }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : "Failed to submit self-check-in";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
