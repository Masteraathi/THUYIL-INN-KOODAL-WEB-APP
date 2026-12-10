"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  BedDouble,
  Calendar,
  CheckCircle2,
  CreditCard,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Plus,
  QrCode,
  ShieldCheck,
  User,
} from "lucide-react";
import type { HostelMaster, PaymentMode, QrPassToken } from "@/types/hostel";
import { SiteFooter } from "@/components/SiteFooter";
import { formatInr } from "@/lib/dates";

export function QrVerifyView({
  initialPass,
  hostel,
  tokenInvalid,
}: {
  initialPass: QrPassToken | null;
  hostel: HostelMaster;
  tokenInvalid?: boolean;
}) {
  const [pass, setPass] = useState<QrPassToken | null>(initialPass);
  const [settlementMode, setSettlementMode] = useState<PaymentMode>("UPI");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justConfirmed, setJustConfirmed] = useState(false);

  async function handleConfirm() {
    if (!pass) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/qr-passes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CONFIRM",
          token: pass.token,
          settleBalanceMode: settlementMode,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Verification failed");
      }
      setPass(json.pass);
      setJustConfirmed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification error");
      if (pass) {
        const check = await fetch(`/api/qr-passes?token=${encodeURIComponent(pass.token)}`);
        const checkJson = await check.json();
        if (checkJson.ok) setPass(checkJson.pass);
      }
    } finally {
      setBusy(false);
    }
  }

  const isConsumed = pass?.status === "VERIFIED_USED";

  return (
    <div className="min-h-screen flex flex-col bg-[#06201F] text-[#FFFFFF]">
      {/* Exact same Dark Teal + Gold architectural header as the 1st Screen */}
      <header className="sticky top-0 z-40 border-b border-[#C9A45C]/30 bg-[#06201F]/95 backdrop-blur-md px-5 py-3.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Plus className="w-4 h-4 stroke-[1.75] text-[#C9A45C]" />
            <div>
              <div className="text-base font-medium tracking-[-0.02em] leading-none text-[#FFFFFF]">
                {hostel.name}
              </div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-[#C9A45C] mt-0.5">
                Madakkulam • Madurai • {hostel.pinCode}
              </div>
            </div>
          </div>
          <Link
            href="/"
            className="px-3.5 py-1.5 border border-[#C9A45C]/40 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] text-[#FFFFFF] text-xs font-medium inline-flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Workspace
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12 arch-cols-teal bg-[#06201F]">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-xl"
        >
          {tokenInvalid || !pass ? (
            <div className="bg-[#0A2B29] border border-[#C9A45C]/40 p-8 text-center space-y-4">
              <Lock className="w-10 h-10 text-[#C9A45C] mx-auto" />
              <h1 className="text-3xl font-medium tracking-[-0.03em] text-[#FFFFFF]">
                Invalid QR Verification Link
              </h1>
              <p className="text-xs text-[#FFFFFF]/70">
                This QR pass does not exist or has expired. Please request a fresh one-time QR
                pass from Thuyil Inn Koodal Reception.
              </p>
            </div>
          ) : isConsumed && !justConfirmed ? (
            <div className="bg-[#0A2B29] text-[#FFFFFF] border border-[#C9A45C]/45 p-8 text-center space-y-4">
              <Lock className="w-10 h-10 mx-auto text-[#C9A45C]" />
              <div className="text-[10px] font-mono-code uppercase tracking-[0.22em] text-[#C9A45C]">
                One-Time QR Link Expired
              </div>
              <h1 className="text-3xl font-medium tracking-[-0.03em]">
                Already Verified &amp; Consumed
              </h1>
              <p className="text-xs text-[#FFFFFF]/75 leading-relaxed">
                This unique {pass.purpose === "CHECKIN" ? "Check-In" : "Check-Out"} QR pass for{" "}
                <span className="font-semibold text-[#C9A45C]">{pass.guestName}</span> (
                <span className="font-mono-code text-[#FFFFFF]">{pass.bookingCode}</span>) was verified on{" "}
                {new Date(pass.usedAt || pass.createdAt).toLocaleString("en-IN")}. One-time
                verification links cannot be used again.
              </p>
              <div className="pt-2 text-[11px] text-[#C9A45C]">
                Assistance: {hostel.phone}
              </div>
            </div>
          ) : justConfirmed ? (
            <div className="bg-[#0A2B29] text-[#FFFFFF] border border-[#C9A45C]/55 p-8 text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 text-[#C9A45C] mx-auto" />
              <div className="text-[10px] font-mono-code uppercase tracking-[0.22em] text-[#C9A45C]">
                Verified • Single-Use Pass Consumed
              </div>
              <h1 className="text-3xl font-medium tracking-[-0.03em]">
                {pass.purpose === "CHECKIN" ? "Guest Check-In Confirmed" : "Guest Check-Out Confirmed"}
              </h1>
              <p className="text-xs text-[#FFFFFF]/80 leading-relaxed">
                Thank you, <strong className="text-[#C9A45C]">{pass.guestName}</strong>. Your{" "}
                {pass.purpose === "CHECKIN" ? "arrival" : "departure & GST invoice settlement"} for{" "}
                <span className="font-mono-code text-[#FFFFFF]">{pass.bookingCode}</span> (Bunk{" "}
                {pass.bedCodes.join(", ")}) is complete. This QR link is now permanently deactivated.
              </p>
              <div className="bg-[#061A19] border border-[#C9A45C]/30 p-4 text-xs text-left space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#C9A45C]">Verified Timestamp:</span>
                  <span>
                    {new Date(pass.usedAt || new Date().toISOString()).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#C9A45C]">Property:</span>
                  <span>{hostel.name}, Madurai</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#0A2B29] border border-[#C9A45C]/45 shadow-2xl overflow-hidden">
              <div className="bg-[#061A19] text-[#FFFFFF] px-6 py-5 border-b border-[#C9A45C]/30 flex items-center justify-between">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-mono-code uppercase tracking-[0.2em] text-[#C9A45C]">
                    <QrCode className="w-3.5 h-3.5" /> One-Time Guest{" "}
                    {pass.purpose === "CHECKIN" ? "Check-In" : "Check-Out"} Pass
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.03em] mt-1">
                    {pass.purpose === "CHECKIN"
                      ? "Confirm Your Arrival"
                      : "Confirm Your Check-Out"}
                  </h1>
                </div>
                <span className="px-2.5 py-1 bg-[#C9A45C] text-[#06201F] text-[10px] font-mono-code font-bold">
                  ACTIVE · 1-TIME
                </span>
              </div>

              <div className="p-6 space-y-5">
                {error && (
                  <div className="border border-[#C9A45C] bg-[#061A19] p-3 text-xs text-[#FFFFFF]">
                    {error}
                  </div>
                )}

                <div className="border border-[#C9A45C]/30 bg-[#061A19] p-5 space-y-4">
                  <div className="flex items-start justify-between border-b border-[#C9A45C]/20 pb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#C9A45C] text-[#06201F] flex items-center justify-center font-semibold text-base">
                        {pass.guestName.charAt(0)}
                      </div>
                      <div>
                        <div className="text-lg font-medium text-[#FFFFFF]">{pass.guestName}</div>
                        <div className="text-xs text-[#FFFFFF]/65 flex items-center gap-2">
                          <User className="w-3 h-3 text-[#C9A45C]" /> {pass.guestGender} · {pass.guestMobile}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] uppercase tracking-wider text-[#C9A45C]">
                        Booking ID
                      </div>
                      <div className="font-mono-code text-xs font-bold text-[#FFFFFF]">{pass.bookingCode}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[#C9A45C] block">Registered Date</span>
                      <span className="font-semibold text-[#FFFFFF] inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#C9A45C]" /> {pass.registeredDate}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#C9A45C] block">Assigned Bunk(s)</span>
                      <span className="font-semibold text-[#FFFFFF] inline-flex items-center gap-1">
                        <BedDouble className="w-3.5 h-3.5 text-[#C9A45C]" /> {pass.bedCodes.join(", ")}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#C9A45C] block">Stay Schedule</span>
                      <span className="font-medium text-[#FFFFFF]">
                        {pass.checkInDate} → {pass.checkOutDate}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#C9A45C] block">Verified ID (Masked)</span>
                      <span className="font-mono-code font-medium text-[#FFFFFF]">
                        {pass.idType}: {pass.idNumberMasked}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#C9A45C] block">Total Tariff</span>
                      <span className="font-semibold text-[#FFFFFF]">{formatInr(pass.totalAmount)}</span>
                    </div>
                    <div>
                      <span className="text-[#C9A45C] block">Balance Due</span>
                      <span className="font-bold text-[#C9A45C]">{formatInr(pass.balanceAmount)}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#C9A45C]/20 text-[11px] text-[#FFFFFF]/65 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0 text-[#C9A45C]" />
                    <span>
                      {hostel.name} · {hostel.address}, {hostel.city} - {hostel.pinCode}
                    </span>
                  </div>
                </div>

                {pass.purpose === "CHECKOUT" && pass.balanceAmount > 0 && (
                  <div className="border border-[#C9A45C]/30 bg-[#061A19] p-3.5 text-xs space-y-2">
                    <div className="font-medium text-[#C9A45C] flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4" /> Settle Balance ({formatInr(pass.balanceAmount)})
                      on Check-Out
                    </div>
                    <select
                      value={settlementMode}
                      onChange={(e) => setSettlementMode(e.target.value as PaymentMode)}
                      className="w-full border border-[#C9A45C]/35 bg-[#0A2B29] px-3 py-2 text-[#FFFFFF]"
                    >
                      <option value="UPI">UPI</option>
                      <option value="Cash">Cash at Desk</option>
                      <option value="Payment Gateway">Payment Gateway</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                    </select>
                  </div>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleConfirm}
                  className="w-full py-3.5 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-semibold text-sm flex items-center justify-center gap-2 transition"
                >
                  {pass.purpose === "CHECKIN" ? (
                    <LogIn className="w-4 h-4" />
                  ) : (
                    <LogOut className="w-4 h-4" />
                  )}
                  {busy
                    ? "Verifying & Updating Dormitory..."
                    : pass.purpose === "CHECKIN"
                    ? "Confirm Guest Check-In"
                    : "Confirm Guest Check-Out"}
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#FFFFFF]/65">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C9A45C]" />
                  Single-use link — permanently expires once confirmed.
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </main>

      <SiteFooter />
    </div>
  );
}
