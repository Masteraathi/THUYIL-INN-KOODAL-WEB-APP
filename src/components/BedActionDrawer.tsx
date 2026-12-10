"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRightLeft,
  BedDouble,
  CalendarPlus,
  CheckCircle2,
  Clock,
  CreditCard,
  LogOut,
  QrCode,
  ShieldAlert,
  Sparkles,
  User,
  Wrench,
  X,
} from "lucide-react";
import type { BedSnapshot, BookingSource, HostelSnapshot, PaymentMode } from "@/types/hostel";
import { STATUS_COLORS } from "@/components/Dormitory3DScene";
import { addDays, formatInr, todayIso } from "@/lib/dates";

interface BedActionDrawerProps {
  bedSnap: BedSnapshot | null;
  snapshot: HostelSnapshot;
  onClose: () => void;
  onActionSuccess: (updated: HostelSnapshot, toast: string) => void;
  onStartReallocate: (bookingId: string, fromBedCode: string) => void;
  onViewGuest: (guestId: string) => void;
}

export function BedActionDrawer({
  bedSnap,
  snapshot,
  onClose,
  onActionSuccess,
  onStartReallocate,
  onViewGuest,
}: BedActionDrawerProps) {
  const [subMode, setSubMode] = useState<
    "NONE" | "ALLOCATE" | "EXTEND" | "CHECKOUT" | "MAINTENANCE"
  >("NONE");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const today = todayIso();
  const [guestName, setGuestName] = useState("");
  const [guestMobile, setGuestMobile] = useState("");
  const [guestCity, setGuestCity] = useState("");
  const [guestState, setGuestState] = useState("");
  const [guestGender, setGuestGender] = useState<"MALE" | "FEMALE">("MALE");
  const [source, setSource] = useState<BookingSource>("Walk-in");
  const [checkInDate, setCheckInDate] = useState(today);
  const [checkOutDate, setCheckOutDate] = useState(addDays(today, 2));
  const [idNumber, setIdNumber] = useState("");
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [immediateCheckin, setImmediateCheckin] = useState(true);

  const [extendToDate, setExtendToDate] = useState(
    bedSnap?.booking ? addDays(bedSnap.booking.checkOutDate, 2) : addDays(today, 3)
  );
  const [altBedCode, setAltBedCode] = useState("");

  const [checkoutMode, setCheckoutMode] = useState<PaymentMode>("UPI");
  const [extraFee, setExtraFee] = useState("0");

  const [maintCat, setMaintCat] = useState<
    "Bed damage" | "Mattress" | "Electrical" | "AC/Fan" | "Plumbing" | "Locks"
  >("Electrical");
  const [maintDesc, setMaintDesc] = useState("");

  if (!bedSnap) return null;

  const statusMeta = STATUS_COLORS[bedSnap.visualStatus];
  const { bed, booking, guest, allocation, housekeepingTask, maintenanceRecord } = bedSnap;
  const checkinRec = booking
    ? snapshot.checkins.find((c) => c.bookingId === booking.id && c.bedCode === bed.bedCode)
    : undefined;

  async function callBedAction(payload: Record<string, unknown>, successMsg: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/beds/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, targetDate: snapshot.targetDate }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Action failed");
      setSubMode("NONE");
      onActionSuccess(data.snapshot, successMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Operation failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleAllocateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source,
          checkInDate,
          checkOutDate,
          bedCodes: [bed.bedCode],
          immediateCheckin,
          advanceAmount: Number(advanceAmount) || 0,
          paymentMode: "UPI",
          guest: {
            fullName: guestName,
            gender: guestGender,
            mobile: guestMobile,
            addressLine: guestCity ? `${guestCity} Residence` : "Front Desk Verified",
            city: guestCity || "Madurai",
            district: guestCity || "Madurai",
            state: guestState || "Tamil Nadu",
            pinCode: "625003",
            idType: "AADHAAR",
            idNumber,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Allocation failed");
      setSubMode("NONE");
      setGuestName("");
      setGuestMobile("");
      setIdNumber("");
      onActionSuccess(data.snapshot, `Allocated ${bed.bedCode} to ${guestName}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to allocate");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        data-scroll-lock="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex justify-end bg-[#06201F]/75 backdrop-blur-xs"
        onClick={onClose}
      >
        <motion.aside
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md h-full bg-[#06201F] border-l border-[#C9A45C]/40 p-5 overflow-y-auto shadow-2xl flex flex-col gap-4"
        >
          {/* Header */}
          <div className="flex items-start justify-between border-b border-[#C9A45C]/25 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <BedDouble className="w-5 h-5 text-[#C9A45C]" />
                <h2 className="text-2xl font-medium tracking-tight text-[#FFFFFF]">
                  Bunk {bed.bedCode}
                </h2>
                <span
                  className="text-[10px] font-semibold px-2.5 py-0.5 border border-[#C9A45C]/45 bg-[#0A2B29] text-[#C9A45C]"
                >
                  {statusMeta.label}
                </span>
              </div>
              <p className="text-xs text-[#FFFFFF]/65 mt-1">
                {bed.cabinCode === "C1" ? "Cabin 1 — Vaigai Courtyard" : "Cabin 2 — Koodal Heritage"} •{" "}
                {bed.level} Ortho Bunk • {formatInr(bed.baseTariff)}/night
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 border border-[#C9A45C]/30 bg-[#0A2B29] text-[#FFFFFF] hover:bg-[#C9A45C] hover:text-[#06201F] transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {error && (
            <div className="bg-[#061A19] border border-[#C9A45C] px-3 py-2 text-xs text-[#FFFFFF]">
              {error}
            </div>
          )}

          {/* Guest & Booking Details */}
          {booking && guest ? (
            <div className="bg-[#0A2B29] border border-[#C9A45C]/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 bg-[#C9A45C] text-[#06201F] flex items-center justify-center font-semibold text-base">
                    {guest.fullName.charAt(0)}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#FFFFFF]">{guest.fullName}</div>
                    <div className="text-xs text-[#FFFFFF]/65">
                      {guest.permanentGuestCode} • {guest.gender} • {guest.mobile}
                    </div>
                  </div>
                </div>
                <span className="text-[11px] px-2 py-0.5 bg-[#061A19] border border-[#C9A45C]/35 text-[#C9A45C]">
                  {booking.source}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-[#C9A45C]/20">
                <div>
                  <span className="text-[#C9A45C] block">Booking ID</span>
                  <span className="font-mono-code font-semibold text-[#FFFFFF]">{booking.bookingCode}</span>
                </div>
                <div>
                  <span className="text-[#C9A45C] block">Booking Status</span>
                  <span className="font-semibold text-[#E5C785]">{booking.status}</span>
                </div>
                <div>
                  <span className="text-[#C9A45C] block">Check-in</span>
                  <span className="text-[#FFFFFF]">
                    {checkinRec
                      ? new Date(checkinRec.actualCheckin).toLocaleString("en-IN", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })
                      : `${booking.checkInDate} (Scheduled)`}
                  </span>
                </div>
                <div>
                  <span className="text-[#C9A45C] block">Check-out</span>
                  <span className="text-[#FFFFFF]">{booking.checkOutDate} (11:00 AM)</span>
                </div>
                <div>
                  <span className="text-[#C9A45C] block">Paid / Total</span>
                  <span className="text-[#FFFFFF]">
                    {formatInr(booking.paidAmount)} / {formatInr(booking.totalAmount)}
                  </span>
                </div>
                <div>
                  <span className="text-[#C9A45C] block">Balance Due</span>
                  <span
                    className={`font-bold ${
                      booking.balanceAmount > 0 ? "text-[#C9A45C]" : "text-[#FFFFFF]"
                    }`}
                  >
                    {formatInr(booking.balanceAmount)}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#0A2B29] border border-[#C9A45C]/30 p-4 text-xs text-[#FFFFFF]/80 space-y-2">
              <div className="font-semibold text-[#FFFFFF]">Bed Operational State: {bed.operationalState}</div>
              {housekeepingTask && (
                <div className="text-[#C9A45C]">
                  Housekeeping ({housekeepingTask.assignedTo}):{" "}
                  {housekeepingTask.status.replace(/_/g, " ")} — {housekeepingTask.notes}
                </div>
              )}
              {maintenanceRecord && (
                <div className="text-[#E5C785]">
                  Maintenance ({maintenanceRecord.ticketCode}): {maintenanceRecord.category} —{" "}
                  {maintenanceRecord.description}
                </div>
              )}
              {!housekeepingTask && !maintenanceRecord && (
                <div>This bunk is inspected, sanitized, and ready for immediate allocation.</div>
              )}
            </div>
          )}

          {/* Quick-Action Buttons */}
          <div className="grid grid-cols-2 gap-2">
            {bedSnap.visualStatus === "AVAILABLE" && (
              <button
                type="button"
                onClick={() => setSubMode("ALLOCATE")}
                className="col-span-2 py-2.5 px-3 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold text-xs flex items-center justify-center gap-2 transition"
              >
                <Sparkles className="w-4 h-4" /> Allocate Bunk (Walk-in / Booking)
              </button>
            )}

            {allocation?.allocationState === "RESERVED" && booking && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  callBedAction(
                    { action: "CHECKIN", bookingId: booking.id },
                    `Checked in ${booking.primaryGuestName} to ${bed.bedCode}`
                  )
                }
                className="col-span-2 py-2.5 px-3 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold text-xs flex items-center justify-center gap-2 transition"
              >
                <CheckCircle2 className="w-4 h-4" /> Approve &amp; Check-in Now
              </button>
            )}

            {booking && allocation && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onStartReallocate(booking.id, bed.bedCode);
                    onClose();
                  }}
                  className="py-2 px-3 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] border border-[#C9A45C]/40 text-[#C9A45C] font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" /> Reallocate (3D Arc)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExtendToDate(addDays(booking.checkOutDate, 2));
                    setSubMode("EXTEND");
                  }}
                  className="py-2 px-3 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] border border-[#C9A45C]/40 text-[#C9A45C] font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <CalendarPlus className="w-3.5 h-3.5" /> Extend Stay
                </button>
                {allocation.allocationState === "ACTIVE" && (
                  <button
                    type="button"
                    onClick={() => setSubMode("CHECKOUT")}
                    className="py-2 px-3 bg-[#061A19] hover:bg-[#C9A45C] hover:text-[#06201F] border border-[#C9A45C]/45 text-[#FFFFFF] font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Checkout
                  </button>
                )}
              </>
            )}

            {guest && (
              <button
                type="button"
                onClick={() => {
                  onViewGuest(guest.id);
                  onClose();
                }}
                className="py-2 px-3 bg-[#0A2B29] hover:border-[#FFFFFF] border border-[#C9A45C]/30 text-[#FFFFFF] font-semibold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <User className="w-3.5 h-3.5 text-[#C9A45C]" /> View Guest
              </button>
            )}

            {housekeepingTask && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const next =
                    housekeepingTask.status === "CLEANING_PENDING"
                      ? "CLEANING_IN_PROGRESS"
                      : housekeepingTask.status === "CLEANING_IN_PROGRESS"
                      ? "INSPECTION_PENDING"
                      : "CLEAN_READY";
                  callBedAction(
                    { action: "HOUSEKEEPING_ADVANCE", taskId: housekeepingTask.id, nextStatus: next },
                    `Housekeeping ${bed.bedCode} → ${next.replace(/_/g, " ")}`
                  );
                }}
                className="col-span-2 py-2.5 px-3 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] border border-[#C9A45C]/45 text-[#C9A45C] font-semibold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <Sparkles className="w-3.5 h-3.5" /> Advance Housekeeping (
                {housekeepingTask.status === "CLEANING_PENDING"
                  ? "Start Cleaning"
                  : housekeepingTask.status === "CLEANING_IN_PROGRESS"
                  ? "Mark Inspection Pending"
                  : "Approve Inspection → Clean & Ready"}
                )
              </button>
            )}

            {maintenanceRecord ? (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  callBedAction(
                    { action: "RESOLVE_MAINTENANCE", ticketId: maintenanceRecord.id },
                    `Maintenance resolved; ${bed.bedCode} released as READY`
                  )
                }
                className="col-span-2 py-2.5 px-3 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-semibold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <Wrench className="w-3.5 h-3.5" /> Resolve Maintenance &amp; Release Bed
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSubMode("MAINTENANCE")}
                className="col-span-2 py-2 px-3 bg-[#061A19] hover:border-[#FFFFFF] border border-[#C9A45C]/40 text-[#C9A45C] font-semibold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <ShieldAlert className="w-3.5 h-3.5" /> Block for Maintenance
              </button>
            )}
          </div>

          {/* Sub-forms inside Drawer */}
          {subMode === "ALLOCATE" && (
            <form
              onSubmit={handleAllocateSubmit}
              className="bg-[#0A2B29] border border-[#C9A45C]/40 p-4 space-y-2.5 text-xs"
            >
              <div className="font-bold text-[#C9A45C]">Quick Bed Allocation — {bed.bedCode}</div>
              <input
                required
                placeholder="Guest Full Name (as per ID)"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Mobile (+91 ...)"
                  value={guestMobile}
                  onChange={(e) => setGuestMobile(e.target.value)}
                  className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                />
                <select
                  value={guestGender}
                  onChange={(e) => setGuestGender(e.target.value as "MALE" | "FEMALE")}
                  className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="City"
                  value={guestCity}
                  onChange={(e) => setGuestCity(e.target.value)}
                  className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                />
                <input
                  required
                  placeholder="State"
                  value={guestState}
                  onChange={(e) => setGuestState(e.target.value)}
                  className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={checkInDate}
                  onChange={(e) => setCheckInDate(e.target.value)}
                  className="bg-[#061A19] border border-[#C9A45C]/30 px-2.5 py-2 text-[#FFFFFF]"
                />
                <input
                  type="date"
                  value={checkOutDate}
                  onChange={(e) => setCheckOutDate(e.target.value)}
                  className="bg-[#061A19] border border-[#C9A45C]/30 px-2.5 py-2 text-[#FFFFFF]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value as BookingSource)}
                  className="bg-[#061A19] border border-[#C9A45C]/30 px-2.5 py-2 text-[#FFFFFF]"
                >
                  <option value="Walk-in">Walk-in</option>
                  <option value="Google/Direct">Google/Direct</option>
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="MakeMyTrip">MakeMyTrip</option>
                  <option value="Goibibo">Goibibo</option>
                </select>
                <input
                  placeholder="Advance ₹ (optional)"
                  type="number"
                  value={advanceAmount}
                  onChange={(e) => setAdvanceAmount(e.target.value)}
                  className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                />
              </div>
              <input
                required
                placeholder="Government ID Number (Aadhaar / Passport / DL)"
                value={idNumber}
                onChange={(e) => setIdNumber(e.target.value)}
                className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF] font-mono-code"
              />
              <label className="flex items-center gap-2 text-[#FFFFFF]/80">
                <input
                  type="checkbox"
                  checked={immediateCheckin}
                  onChange={(e) => setImmediateCheckin(e.target.checked)}
                  className="accent-[#C9A45C]"
                />
                Immediate physical check-in
              </label>
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 py-2 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold transition"
                >
                  {busy ? "Locking & Saving..." : "Confirm Allocation"}
                </button>
                <button
                  type="button"
                  onClick={() => setSubMode("NONE")}
                  className="px-3 py-2 border border-[#C9A45C]/30 bg-[#061A19] text-[#FFFFFF] transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {subMode === "EXTEND" && booking && (
            <div className="bg-[#0A2B29] border border-[#C9A45C]/40 p-4 space-y-2.5 text-xs">
              <div className="font-bold text-[#C9A45C]">Extend Stay — {booking.bookingCode}</div>
              <label className="block text-[#FFFFFF]/70">New Check-out Date</label>
              <input
                type="date"
                value={extendToDate}
                onChange={(e) => setExtendToDate(e.target.value)}
                className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
              />
              <label className="block text-[#FFFFFF]/70">
                Optional Alt Bed (if {bed.bedCode} is booked ahead)
              </label>
              <select
                value={altBedCode}
                onChange={(e) => setAltBedCode(e.target.value)}
                className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
              >
                <option value="">Keep same bed ({bed.bedCode}) if available</option>
                {snapshot.beds
                  .filter((b) => b.visualStatus === "AVAILABLE")
                  .map((b) => (
                    <option key={b.bed.id} value={b.bed.bedCode}>
                      {b.bed.bedCode} ({formatInr(b.bed.baseTariff)}/nt)
                    </option>
                  ))}
              </select>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    callBedAction(
                      {
                        action: "EXTEND_STAY",
                        bookingId: booking.id,
                        requestedEndDate: extendToDate,
                        alternativeBedCode: altBedCode || undefined,
                      },
                      `Stay extended to ${extendToDate}`
                    )
                  }
                  className="flex-1 py-2 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold transition"
                >
                  Approve Extension
                </button>
                <button
                  type="button"
                  onClick={() => setSubMode("NONE")}
                  className="px-3 py-2 border border-[#C9A45C]/30 bg-[#061A19] text-[#FFFFFF] transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {subMode === "CHECKOUT" && booking && (
            <div className="bg-[#0A2B29] border border-[#C9A45C]/45 p-4 space-y-2.5 text-xs">
              <div className="font-bold text-[#C9A45C]">Complete Checkout — {booking.bookingCode}</div>
              <div className="flex justify-between text-[#FFFFFF]/80">
                <span>Outstanding Balance:</span>
                <span className="font-bold text-[#FFFFFF]">{formatInr(booking.balanceAmount)}</span>
              </div>
              <select
                value={checkoutMode}
                onChange={(e) => setCheckoutMode(e.target.value as PaymentMode)}
                className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Payment Gateway">Payment Gateway</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
              <input
                type="number"
                placeholder="Extra Charges / Damage ₹"
                value={extraFee}
                onChange={(e) => setExtraFee(e.target.value)}
                className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
              />
              <p className="text-[11px] text-[#FFFFFF]/65">
                Checkout auto-generates an immutable GST Invoice, settles balance, releases future bed
                allocation, and triggers a Housekeeping turnover task.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    callBedAction(
                      {
                        action: "CHECKOUT",
                        bookingId: booking.id,
                        settleBalanceMode: checkoutMode,
                        extraDamageOrFee: Number(extraFee) || 0,
                      },
                      `Checked out ${booking.primaryGuestName}; Invoice issued & Housekeeping queued`
                    )
                  }
                  className="flex-1 py-2 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold transition"
                >
                  Confirm Checkout &amp; Invoice
                </button>
                <button
                  type="button"
                  onClick={() => setSubMode("NONE")}
                  className="px-3 py-2 border border-[#C9A45C]/30 bg-[#061A19] text-[#FFFFFF] transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {subMode === "MAINTENANCE" && (
            <div className="bg-[#0A2B29] border border-[#C9A45C]/45 p-4 space-y-2.5 text-xs">
              <div className="font-bold text-[#C9A45C]">Block {bed.bedCode} for Maintenance</div>
              <select
                value={maintCat}
                onChange={(e) => setMaintCat(e.target.value as typeof maintCat)}
                className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
              >
                <option value="Electrical">Electrical</option>
                <option value="Bed damage">Bed damage</option>
                <option value="Mattress">Mattress</option>
                <option value="AC/Fan">AC/Fan</option>
                <option value="Plumbing">Plumbing</option>
                <option value="Locks">Locks</option>
              </select>
              <textarea
                rows={2}
                placeholder="Describe issue (immediately blocks bed in 3D view)"
                value={maintDesc}
                onChange={(e) => setMaintDesc(e.target.value)}
                className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    callBedAction(
                      {
                        action: "BLOCK_MAINTENANCE",
                        bedCode: bed.bedCode,
                        category: maintCat,
                        severity: "HIGH",
                        description: maintDesc || `${maintCat} inspection required`,
                        blocksBed: true,
                      },
                      `Bed ${bed.bedCode} blocked for maintenance`
                    )
                  }
                  className="flex-1 py-2 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold transition"
                >
                  Block Bed Now
                </button>
                <button
                  type="button"
                  onClick={() => setSubMode("NONE")}
                  className="px-3 py-2 border border-[#C9A45C]/30 bg-[#061A19] text-[#FFFFFF] transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Extension & Transfer History */}
          <div className="space-y-2 pt-2 border-t border-[#C9A45C]/20">
            <div className="text-xs font-semibold text-[#FFFFFF] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#C9A45C]" /> Transfer &amp; Extension History
            </div>
            {bedSnap.transferHistory.length === 0 && bedSnap.extensionHistory.length === 0 ? (
              <div className="text-xs text-[#FFFFFF]/55">
                No transfers or extensions recorded for this bed.
              </div>
            ) : (
              <div className="space-y-1.5">
                {bedSnap.transferHistory.map((t) => (
                  <div
                    key={t.id}
                    className="bg-[#0A2B29] border border-[#C9A45C]/25 p-2 text-[11px] text-[#FFFFFF]/85"
                  >
                    <span className="font-semibold text-[#C9A45C]">
                      Transfer {t.fromBedCode} → {t.toBedCode}
                    </span>{" "}
                    ({t.guestName}) — {t.reason}
                  </div>
                ))}
                {bedSnap.extensionHistory.map((e) => (
                  <div
                    key={e.id}
                    className="bg-[#0A2B29] border border-[#C9A45C]/25 p-2 text-[11px] text-[#FFFFFF]/85"
                  >
                    <span className="font-semibold text-[#C9A45C]">
                      Extension +{e.extraNights} nights
                    </span>{" "}
                    to {e.requestedEndDate} ({e.status})
                  </div>
                ))}
              </div>
            )}
          </div>

          {booking && (
            <div className="pt-2 border-t border-[#C9A45C]/20 flex items-center justify-between gap-2 text-[11px]">
              <span className="text-[#FFFFFF]/70 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-[#C9A45C]" /> One-Time QR Pass
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setError(null);
                  try {
                    const purpose = allocation?.allocationState === "ACTIVE" ? "CHECKOUT" : "CHECKIN";
                    const res = await fetch("/api/qr-passes", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ action: "GENERATE", bookingId: booking.id, purpose }),
                    });
                    const data = await res.json();
                    if (!res.ok || !data.ok) throw new Error(data.error);
                    window.open(`/qr/${data.pass.token}`, "_blank");
                    onActionSuccess(
                      data.snapshot,
                      `Generated unique ${purpose} QR for ${booking.primaryGuestName}`
                    );
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Failed to generate QR");
                  } finally {
                    setBusy(false);
                  }
                }}
                className="px-3 py-1.5 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] border border-[#C9A45C]/45 text-[#C9A45C] font-semibold flex items-center gap-1.5 transition"
              >
                <QrCode className="w-3.5 h-3.5" />
                {allocation?.allocationState === "ACTIVE" ? "Generate Check-Out QR" : "Generate Check-In QR"}
              </button>
            </div>
          )}
        </motion.aside>
      </motion.div>
    </AnimatePresence>
  );
}
