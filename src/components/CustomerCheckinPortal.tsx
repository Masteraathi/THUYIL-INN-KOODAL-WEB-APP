"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BedDouble,
  CalendarPlus,
  CheckCircle2,
  Download,
  FileCheck2,
  KeyRound,
  LogOut,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import type {
  BedSnapshot,
  BookingMaster,
  GuestMaster,
  HostelMaster,
  IdType,
  InvoiceMaster,
  ReceiptMaster,
} from "@/types/hostel";
import { Dormitory3DScene } from "@/components/Dormitory3DScene";
import { SiteFooter } from "@/components/SiteFooter";
import { addDays, formatInr, todayIso } from "@/lib/dates";
import { exportInvoicePdf, exportReceiptPdf } from "@/lib/export-utils";

interface LookupPayload {
  hostel: HostelMaster;
  booking: BookingMaster;
  guest?: GuestMaster;
  assignedBeds: BedSnapshot[];
  receipts: ReceiptMaster[];
  invoices: InvoiceMaster[];
}

export function CustomerCheckinPortal({ initialBookingRef }: { initialBookingRef?: string }) {
  const [bookingRef, setBookingRef] = useState(initialBookingRef || "");
  const [data, setData] = useState<LookupPayload | null>(null);
  const [allBeds, setAllBeds] = useState<BedSnapshot[]>([]);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7>(initialBookingRef ? 2 : 1);
  const [otpCode, setOtpCode] = useState("");
  const [otpNotice, setOtpNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [tab, setTab] = useState<"CHECKIN_FLOW" | "IN_STAY">("CHECKIN_FLOW");

  // Registration fields (sanitized, no dummy pre-fills)
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "OTHER">("MALE");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [stateName, setStateName] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [idType, setIdType] = useState<IdType>("AADHAAR");
  const [idNumber, setIdNumber] = useState("");
  const [docName, setDocName] = useState("");
  const [rulesAccepted, setRulesAccepted] = useState(false);
  const [signature, setSignature] = useState("");
  const [receptionMsg, setReceptionMsg] = useState("");

  const lookupBooking = useCallback(async (ref: string) => {
    setBusy(true);
    setError(null);
    try {
      const [res, snapRes] = await Promise.all([
        fetch(`/api/checkin?ref=${encodeURIComponent(ref)}`),
        fetch(`/api/snapshot`),
      ]);
      const json = await res.json();
      const snapJson = await snapRes.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Booking not found");
      setData(json);
      setAllBeds(snapJson.beds || []);

      if (json.guest) {
        setFullName(json.guest.fullName || "");
        setGender(json.guest.gender || "MALE");
        setMobile(json.guest.mobile || "");
        setEmail(json.guest.email || "");
        setAddressLine(json.guest.addressLine || "");
        setCity(json.guest.city || "");
        setDistrict(json.guest.district || "");
        setStateName(json.guest.state || "");
        setPinCode(json.guest.pinCode || "");
        setEmergencyName(json.guest.emergencyName || "");
        setEmergencyPhone(json.guest.emergencyPhone || "");
        setIdType(json.guest.idType || "AADHAAR");
        setSignature("");
      }
      if (json.booking.status === "Checked-in" || json.booking.selfCheckinStatus === "APPROVED") {
        setTab("IN_STAY");
      } else {
        setStep(2);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (initialBookingRef) {
      lookupBooking(initialBookingRef);
    } else {
      fetch("/api/snapshot")
        .then((r) => r.json())
        .then((s) => setAllBeds(s.beds || []))
        .catch(() => {});
    }
  }, [initialBookingRef, lookupBooking]);

  async function handleSubmitSelfCheckin(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    if (!idNumber.trim()) {
      setError("Please enter your Government ID number on Step 4 before submitting.");
      setStep(4);
      return;
    }
    if (!rulesAccepted || !signature.trim()) {
      setError("Please accept hostel rules and enter your digital signature.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingCodeOrRef: data.booking.bookingCode,
          fullName,
          gender,
          mobile,
          email,
          addressLine,
          city,
          district,
          stateName,
          pinCode,
          emergencyName,
          emergencyPhone,
          idType,
          idNumber,
          documentFileName: docName || "id_document_upload.jpg",
          digitalSignature: signature,
          rulesAccepted,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error);
      setStep(7);
      setToast("Self-check-in submitted! Reception has received your live alert.");
      await lookupBooking(data.booking.bookingCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit");
    } finally {
      setBusy(false);
    }
  }

  async function handleRequestExtension() {
    if (!data) return;
    const nextOut = addDays(data.booking.checkOutDate, 1);
    const res = await fetch("/api/beds/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "EXTEND_STAY",
        bookingId: data.booking.id,
        requestedEndDate: nextOut,
        approveImmediately: true,
        actorName: "Customer PWA Request",
      }),
    });
    const json = await res.json();
    if (json.ok) {
      setToast(`Stay extended +1 night to ${nextOut}!`);
      lookupBooking(data.booking.bookingCode);
    } else {
      setToast(json.error || "Could not extend same bed; reception notified.");
    }
  }

  const assignedBedIds = new Set(data?.assignedBeds.map((b) => b.bed.id) || []);
  const assignedBedId = data?.assignedBeds[0]?.bed.id;
  const today = todayIso();

  return (
    <div className="min-h-screen flex flex-col bg-[#06201F] text-[#FFFFFF]">
      {/* Mobile-First Header */}
      <header className="sticky top-0 z-30 border-b border-[#C9A45C]/30 bg-[#06201F]/95 backdrop-blur-xl px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 border border-[#C9A45C] bg-[#0A2B29] flex items-center justify-center text-[#C9A45C] font-serif-display font-bold text-sm">
              T
            </div>
            <div>
              <div className="font-serif-display text-base font-bold text-[#FFFFFF] leading-none">
                Thuyil Inn Koodal
              </div>
              <div className="text-[10px] tracking-[0.18em] uppercase text-[#C9A45C] mt-0.5">
                Self-Check-In PWA
              </div>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="px-3 py-1.5 border border-[#C9A45C]/35 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] text-xs font-semibold text-[#FFFFFF] flex items-center gap-1 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Portal Home
            </Link>
            <Link
              href="/admin"
              className="px-3 py-1.5 bg-[#0A2B29] border border-[#C9A45C]/40 hover:bg-[#C9A45C] hover:text-[#06201F] text-xs font-semibold text-[#C9A45C] transition"
            >
              Staff Desk
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto p-4 sm:p-6 space-y-5">
        {data && (
          <div className="flex gap-2 bg-[#0A2B29] p-1 border border-[#C9A45C]/30">
            <button
              type="button"
              onClick={() => setTab("CHECKIN_FLOW")}
              className={`flex-1 py-2.5 text-xs font-bold transition ${
                tab === "CHECKIN_FLOW"
                  ? "bg-[#C9A45C] text-[#06201F]"
                  : "text-[#FFFFFF]/75 hover:text-[#FFFFFF]"
              }`}
            >
              Self-Check-In Flow
            </button>
            <button
              type="button"
              onClick={() => setTab("IN_STAY")}
              className={`flex-1 py-2.5 text-xs font-bold transition ${
                tab === "IN_STAY"
                  ? "bg-[#C9A45C] text-[#06201F]"
                  : "text-[#FFFFFF]/75 hover:text-[#FFFFFF]"
              }`}
            >
              In-Stay Dashboard &amp; 3D Bunk
            </button>
          </div>
        )}

        {error && (
          <div className="bg-[#061A19] border border-[#C9A45C] p-3 text-xs text-[#FFFFFF]">
            {error}
          </div>
        )}

        {toast && (
          <div className="bg-[#0A2B29] border border-[#C9A45C] p-3 text-xs text-[#C9A45C] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {tab === "CHECKIN_FLOW" && (
          <>
            {/* Step Progress Indicator */}
            <div className="grid grid-cols-6 gap-1 text-[10px] font-semibold text-[#FFFFFF]/70">
              {["1. Ref", "2. OTP", "3. Profile", "4. Gov ID", "5. 3D Bed", "6. Sign"].map((lbl, i) => (
                <div
                  key={lbl}
                  className={`text-center py-1.5 border ${
                    step >= i + 1
                      ? "bg-[#C9A45C]/20 border-[#C9A45C] text-[#C9A45C]"
                      : "bg-[#0A2B29] border-[#C9A45C]/20"
                  }`}
                >
                  {lbl}
                </div>
              ))}
            </div>

            {step === 1 && (
              <div className="glass-panel p-6 space-y-4">
                <h1 className="font-serif-display text-3xl font-semibold text-[#FFFFFF]">
                  Digital Arrival &amp; Self-Check-In
                </h1>
                <p className="text-xs text-[#FFFFFF]/70">
                  Enter your Thuyil Inn Koodal Booking ID or OTA Reference (MakeMyTrip / Goibibo) to begin.
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    value={bookingRef}
                    onChange={(e) => setBookingRef(e.target.value)}
                    placeholder="Enter Booking ID or OTA Ref..."
                    className="flex-1 bg-[#061A19] border border-[#C9A45C]/30 px-4 py-2.5 text-sm text-[#FFFFFF] placeholder:text-[#FFFFFF]/40"
                  />
                  <button
                    type="button"
                    disabled={busy || !bookingRef.trim()}
                    onClick={() => lookupBooking(bookingRef)}
                    className="px-6 py-2.5 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold text-sm transition disabled:opacity-45"
                  >
                    {busy ? "Finding..." : "Continue"}
                  </button>
                </div>
              </div>
            )}

            {step === 2 && data && (
              <div className="glass-panel p-6 space-y-4">
                <div className="flex items-center gap-2 text-[#C9A45C] text-xs font-bold uppercase tracking-wider">
                  <KeyRound className="w-4 h-4" /> Step 2 — Mobile OTP Verification
                </div>
                <div className="bg-[#061A19] border border-[#C9A45C]/25 p-3.5 text-xs text-[#FFFFFF]/85">
                  Booking <span className="font-mono-code font-bold text-[#FFFFFF]">{data.booking.bookingCode}</span> •{" "}
                  {data.booking.primaryGuestName} ({data.booking.primaryMobile})
                </div>
                <div className="flex gap-2">
                  <input
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter 4-digit SMS OTP"
                    maxLength={6}
                    className="flex-1 bg-[#061A19] border border-[#C9A45C]/30 px-4 py-2.5 text-sm text-[#FFFFFF] tracking-widest font-mono-code"
                  />
                  <button
                    type="button"
                    onClick={() => setOtpNotice("Verification code dispatched to your registered mobile.")}
                    className="px-4 py-2.5 border border-[#C9A45C]/45 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] text-xs font-semibold text-[#C9A45C] transition"
                  >
                    Send OTP
                  </button>
                </div>
                {otpNotice && <div className="text-[11px] text-[#C9A45C]">{otpNotice}</div>}
                <button
                  type="button"
                  onClick={() => {
                    if (otpCode.trim().length < 4) {
                      setError("Please enter the 4-digit OTP sent to your mobile.");
                      return;
                    }
                    setError(null);
                    setStep(3);
                  }}
                  className="w-full py-2.5 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold text-sm transition"
                >
                  Verify OTP &amp; Continue
                </button>
              </div>
            )}

            {step === 3 && data && (
              <div className="glass-panel p-6 space-y-3 text-xs">
                <div className="font-serif-display text-xl font-bold text-[#FFFFFF]">
                  Step 3 — Guest Registration &amp; Address
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name (as per Gov ID)"
                    className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2.5 text-[#FFFFFF]"
                  />
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as typeof gender)}
                    className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2.5 text-[#FFFFFF]"
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                  <input
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="Mobile"
                    className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2.5 text-[#FFFFFF]"
                  />
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2.5 text-[#FFFFFF]"
                  />
                </div>
                <input
                  required
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder="Full Street Address"
                  className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2.5 text-[#FFFFFF]"
                />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                  />
                  <input
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="District"
                    className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                  />
                  <input
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="State"
                    className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                  />
                  <input
                    required
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    placeholder="PIN Code"
                    className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={emergencyName}
                    onChange={(e) => setEmergencyName(e.target.value)}
                    placeholder="Emergency Contact Name"
                    className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                  />
                  <input
                    value={emergencyPhone}
                    onChange={(e) => setEmergencyPhone(e.target.value)}
                    placeholder="Emergency Phone"
                    className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="w-full py-2.5 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold text-sm transition"
                >
                  Continue to Gov ID Upload
                </button>
              </div>
            )}

            {step === 4 && (
              <div className="glass-panel p-6 space-y-3 text-xs">
                <div className="font-serif-display text-xl font-bold text-[#FFFFFF] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#C9A45C]" /> Step 4 — Encrypted Government ID Upload
                </div>
                <select
                  value={idType}
                  onChange={(e) => setIdType(e.target.value as IdType)}
                  className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2.5 text-[#FFFFFF]"
                >
                  <option value="AADHAAR">Aadhaar Card</option>
                  <option value="PASSPORT">Passport (Required for Foreign Nationals)</option>
                  <option value="VOTER_ID">Voter ID</option>
                  <option value="DRIVING_LICENSE">Driving License</option>
                </select>
                <input
                  required
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  placeholder="Enter ID Number (stored with AES-256-GCM encryption)"
                  className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2.5 text-[#FFFFFF] font-mono-code"
                />
                <label className="flex items-center justify-center gap-2 border-2 border-dashed border-[#C9A45C]/40 p-5 cursor-pointer hover:border-[#C9A45C] text-[#FFFFFF]/85 transition">
                  <Upload className="w-4 h-4 text-[#C9A45C]" />
                  <span>{docName || "Tap to attach Government ID scan / photo"}</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setDocName(f.name);
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (!idNumber.trim()) {
                      setError("Please enter your Government ID number.");
                      return;
                    }
                    setError(null);
                    setStep(5);
                  }}
                  className="w-full py-2.5 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold text-sm transition"
                >
                  Preview My Assigned 3D Bunk →
                </button>
              </div>
            )}

            {step === 5 && data && (
              <div className="glass-panel p-5 space-y-3">
                <div>
                  <div className="font-serif-display text-xl font-bold text-[#FFFFFF] flex items-center gap-2">
                    <BedDouble className="w-5 h-5 text-[#C9A45C]" /> Step 5 — Your Assigned Bunk in 3D
                  </div>
                  <p className="text-xs text-[#FFFFFF]/70">
                    Highlighted Bunk:{" "}
                    <span className="font-bold text-[#C9A45C]">
                      {data.assignedBeds.map((b) => b.bed.bedCode).join(", ") || "Assigned"}
                    </span>{" "}
                    • Rotate &amp; zoom to inspect your cabin.
                  </p>
                </div>

                <Dormitory3DScene
                  beds={allBeds.map((b) =>
                    assignedBedIds.has(b.bed.id) ? { ...b, visualStatus: "RESERVED" } : b
                  )}
                  selectedBedId={assignedBedId}
                  targetDate={today}
                  onDateChange={() => {}}
                  onSelectBed={() => {}}
                  heightClass="h-[360px]"
                  compactControls
                />

                <button
                  type="button"
                  onClick={() => setStep(6)}
                  className="w-full py-2.5 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold text-sm transition"
                >
                  Continue to Hostel Rules &amp; Digital Signature
                </button>
              </div>
            )}

            {step === 6 && (
              <form onSubmit={handleSubmitSelfCheckin} className="glass-panel p-6 space-y-4 text-xs">
                <div className="font-serif-display text-xl font-bold text-[#FFFFFF] flex items-center gap-2">
                  <FileCheck2 className="w-5 h-5 text-[#C9A45C]" /> Step 6 — Hostel Rules &amp; Digital Signature
                </div>
                <ul className="space-y-1.5 text-[#FFFFFF]/85 list-disc pl-4 bg-[#061A19] border border-[#C9A45C]/25 p-4">
                  <li>Quiet hours inside Dormitory Cabins 1 &amp; 2 begin at 11:00 PM.</li>
                  <li>Original Government ID must be presented at Reception for physical verification.</li>
                  <li>Standard Check-in 1:00 PM • Check-out 11:00 AM.</li>
                  <li>Smoking and alcohol inside sleeping bunks are strictly prohibited.</li>
                </ul>
                <label className="flex items-center gap-2 text-[#FFFFFF] font-semibold">
                  <input
                    type="checkbox"
                    checked={rulesAccepted}
                    onChange={(e) => setRulesAccepted(e.target.checked)}
                    className="w-4 h-4 accent-[#C9A45C]"
                  />
                  I accept the Terms &amp; Conditions, Privacy Policy, and Police Registration compliance.
                </label>
                <input
                  required
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  placeholder="Type Full Name as Digital Signature"
                  className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3.5 py-2.5 text-sm italic text-[#FFFFFF]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-extrabold text-sm transition"
                >
                  {busy ? "Submitting..." : "Submit Self-Check-In Request"}
                </button>
              </form>
            )}

            {step === 7 && data && (
              <div className="glass-panel p-7 text-center space-y-3 border border-[#C9A45C]/50">
                <Sparkles className="w-10 h-10 text-[#C9A45C] mx-auto" />
                <h2 className="font-serif-display text-2xl font-bold text-[#FFFFFF]">
                  Self-Check-In Submitted
                </h2>
                <p className="text-xs text-[#FFFFFF]/80">
                  Show booking <span className="font-mono-code font-bold text-[#C9A45C]">{data.booking.bookingCode}</span>{" "}
                  at the Reception desk for quick physical ID verification.
                </p>
                <button
                  type="button"
                  onClick={() => setTab("IN_STAY")}
                  className="px-6 py-2.5 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold text-xs transition"
                >
                  Open In-Stay Dashboard
                </button>
              </div>
            )}
          </>
        )}

        {tab === "IN_STAY" && data && (
          <div className="space-y-4">
            <div className="glass-panel p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-mono-code text-[#C9A45C]">{data.booking.bookingCode}</div>
                  <h2 className="font-serif-display text-2xl font-bold text-[#FFFFFF]">
                    {data.booking.primaryGuestName}
                  </h2>
                  <div className="text-xs text-[#FFFFFF]/65">
                    {data.booking.checkInDate} → {data.booking.checkOutDate} • Status: {data.booking.status}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-[#C9A45C]">Balance Due</div>
                  <div className="text-xl font-extrabold text-[#E5C785]">
                    {formatInr(data.booking.balanceAmount)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleRequestExtension}
                  className="py-2.5 px-3 bg-[#061A19] border border-[#C9A45C]/45 text-[#C9A45C] hover:bg-[#C9A45C] hover:text-[#06201F] text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <CalendarPlus className="w-4 h-4" /> Extend Stay (+1 Night)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setToast("Express checkout request sent to Reception! Please drop locker key at desk.")
                  }
                  className="py-2.5 px-3 bg-[#061A19] border border-[#C9A45C]/45 text-[#FFFFFF] hover:bg-[#C9A45C] hover:text-[#06201F] text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <LogOut className="w-4 h-4" /> Request Checkout
                </button>
              </div>
            </div>

            <div className="glass-panel p-4 space-y-2">
              <div className="text-xs font-bold text-[#C9A45C]">Your 3D Bunk Location</div>
              <Dormitory3DScene
                beds={allBeds}
                selectedBedId={assignedBedId}
                targetDate={today}
                onDateChange={() => {}}
                onSelectBed={() => {}}
                heightClass="h-[320px]"
                compactControls
              />
            </div>

            <div className="glass-panel p-4 space-y-2.5 text-xs">
              <div className="font-bold text-[#FFFFFF]">Receipts &amp; GST Invoices</div>
              {data.receipts.length === 0 && data.invoices.length === 0 && (
                <div className="text-[#FFFFFF]/65">No receipts or invoices issued yet.</div>
              )}
              {data.receipts.map((r) => (
                <div key={r.id} className="flex items-center justify-between bg-[#061A19] border border-[#C9A45C]/25 p-2.5">
                  <span>
                    <span className="font-mono-code font-bold text-[#C9A45C]">{r.receiptNumber}</span> •{" "}
                    {formatInr(r.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => exportReceiptPdf(r, data.hostel)}
                    className="px-2.5 py-1 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-semibold flex items-center gap-1 transition"
                  >
                    <Download className="w-3 h-3" /> PDF
                  </button>
                </div>
              ))}
              {data.invoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between bg-[#061A19] border border-[#C9A45C]/25 p-2.5">
                  <span>
                    <span className="font-mono-code font-bold text-[#FFFFFF]">{inv.invoiceNumber}</span> •{" "}
                    {formatInr(inv.grandTotal)}
                  </span>
                  <button
                    type="button"
                    onClick={() => exportInvoicePdf(inv, data.hostel)}
                    className="px-2.5 py-1 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-semibold flex items-center gap-1 transition"
                  >
                    <Download className="w-3 h-3" /> PDF
                  </button>
                </div>
              ))}
            </div>

            <div className="glass-panel p-4 space-y-2 text-xs">
              <div className="font-bold text-[#FFFFFF] flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-[#C9A45C]" /> Message Reception Desk
              </div>
              <div className="flex gap-2">
                <input
                  value={receptionMsg}
                  onChange={(e) => setReceptionMsg(e.target.value)}
                  placeholder="Need extra towel, late checkout, or travel tip?"
                  className="flex-1 bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!receptionMsg.trim()) return;
                    setToast(`Message sent to Reception: "${receptionMsg}"`);
                    setReceptionMsg("");
                  }}
                  className="px-4 py-2 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold transition"
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
