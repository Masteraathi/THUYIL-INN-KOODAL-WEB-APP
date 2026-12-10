"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Lock,
  LogIn,
  LogOut,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import type { HostelSnapshot, QrPassToken } from "@/types/hostel";
import { formatInr } from "@/lib/dates";

export function QrPassModule({
  snapshot,
  onSnapshotUpdate,
}: {
  snapshot: HostelSnapshot;
  onSnapshotUpdate: (snap: HostelSnapshot, toast: string) => void;
}) {
  const [purpose, setPurpose] = useState<"CHECKIN" | "CHECKOUT">("CHECKIN");
  const eligibleBookings = snapshot.bookings.filter((b) =>
    purpose === "CHECKIN"
      ? b.status === "Confirmed" || b.status === "Partially Paid"
      : b.status === "Checked-in"
  );

  const [selectedBookingId, setSelectedBookingId] = useState<string>(
    eligibleBookings[0]?.id || ""
  );
  const [activePass, setActivePass] = useState<QrPassToken | null>(
    snapshot.qrPasses?.[0] || null
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const first = eligibleBookings[0]?.id || "";
    if (!eligibleBookings.some((b) => b.id === selectedBookingId)) {
      setSelectedBookingId(first);
    }
  }, [purpose, eligibleBookings, selectedBookingId]);

  useEffect(() => {
    if (!activePass) {
      setQrDataUrl("");
      return;
    }
    const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
    const url = `${origin}/qr/${activePass.token}`;
    QRCode.toDataURL(url, {
      width: 260,
      margin: 2,
      color: {
        dark: "#06201F",
        light: "#FFFFFF",
      },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [activePass]);

  async function handleGenerateQr() {
    if (!selectedBookingId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/qr-passes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "GENERATE",
          bookingId: selectedBookingId,
          purpose,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Failed to generate QR");
      setActivePass(data.pass);
      onSnapshotUpdate(
        data.snapshot,
        `Generated unique one-time ${purpose} QR pass for ${data.pass.guestName}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setBusy(false);
    }
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const activeUrl = activePass ? `${origin}/qr/${activePass.token}` : "";

  return (
    <div className="space-y-4">
      <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-medium text-[#FFFFFF] flex items-center gap-2">
            <QrCode className="w-5 h-5 text-[#C9A45C]" /> 07 · One-Time QR Check-In &amp; Check-Out Generator
          </h2>
          <p className="text-xs text-[#FFFFFF]/65">
            Generate a unique cryptographic QR pass for each guest. When scanned, the guest confirms
            Check-In or Check-Out with their registered details—and the QR link permanently expires after 1 verification.
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-[#061A19] border border-[#C9A45C] p-3 text-xs text-[#FFFFFF]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Generator Controls */}
        <div className="lg:col-span-5 glass-panel p-5 space-y-4 text-xs">
          <div className="flex gap-2 bg-[#061A19] p-1 border border-[#C9A45C]/30">
            <button
              type="button"
              onClick={() => setPurpose("CHECKIN")}
              className={`flex-1 py-2 font-medium flex items-center justify-center gap-1.5 transition ${
                purpose === "CHECKIN"
                  ? "bg-[#C9A45C] text-[#06201F] font-semibold"
                  : "text-[#FFFFFF]/70 hover:text-[#FFFFFF]"
              }`}
            >
              <LogIn className="w-3.5 h-3.5" /> Check-In QR
            </button>
            <button
              type="button"
              onClick={() => setPurpose("CHECKOUT")}
              className={`flex-1 py-2 font-medium flex items-center justify-center gap-1.5 transition ${
                purpose === "CHECKOUT"
                  ? "bg-[#C9A45C] text-[#06201F] font-semibold"
                  : "text-[#FFFFFF]/70 hover:text-[#FFFFFF]"
              }`}
            >
              <LogOut className="w-3.5 h-3.5" /> Check-Out QR
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-[#C9A45C] font-semibold block">
              Select {purpose === "CHECKIN" ? "Confirmed / Arriving" : "In-House Checked-In"} Customer
            </label>
            <select
              value={selectedBookingId}
              onChange={(e) => setSelectedBookingId(e.target.value)}
              className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2.5 text-[#FFFFFF]"
            >
              {eligibleBookings.length === 0 && (
                <option value="">No eligible bookings for {purpose}</option>
              )}
              {eligibleBookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bookingCode} — {b.primaryGuestName} ({b.checkInDate} → {b.checkOutDate})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={busy || !selectedBookingId}
            onClick={handleGenerateQr}
            className="w-full py-3 bg-[#C9A45C] text-[#06201F] hover:bg-[#DFC07C] font-semibold flex items-center justify-center gap-2 disabled:opacity-45 transition"
          >
            <QrCode className="w-4 h-4" />
            {busy
              ? "Generating Unique Token..."
              : `Generate Unique One-Time ${purpose === "CHECKIN" ? "Check-In" : "Check-Out"} QR`}
          </button>

          <div className="bg-[#061A19] border border-[#C9A45C]/25 p-3.5 space-y-1.5 text-[11px] text-[#FFFFFF]/75">
            <div className="font-bold text-[#C9A45C] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Security Guarantee
            </div>
            <p>
              Every QR embeds a 192-bit unique token. Scanning opens the customer confirmation card
              displaying registered date, bunk ID, and confirmation button. Once verified, the token
              transitions to <code>VERIFIED_USED</code> and cannot be triggered again.
            </p>
          </div>
        </div>

        {/* Right: Live QR Preview Card */}
        <div className="lg:col-span-7 glass-panel p-5 flex flex-col sm:flex-row items-center gap-6">
          {activePass && qrDataUrl ? (
            <>
              <div className="p-3 bg-[#FFFFFF] border-2 border-[#C9A45C] shrink-0 shadow-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrDataUrl}
                  alt={`QR Code for ${activePass.guestName}`}
                  className="w-48 h-48"
                />
              </div>

              <div className="flex-1 space-y-3 text-xs w-full">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 bg-[#061A19] border border-[#C9A45C]/50 text-[#C9A45C] font-bold">
                    {activePass.purpose === "CHECKIN" ? "CHECK-IN PASS" : "CHECK-OUT PASS"}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 border font-bold flex items-center gap-1 ${
                      activePass.status === "ACTIVE"
                        ? "border-[#C9A45C] bg-[#C9A45C]/15 text-[#C9A45C]"
                        : "border-[#FFFFFF]/25 bg-[#061A19] text-[#FFFFFF]/65"
                    }`}
                  >
                    {activePass.status === "ACTIVE" ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <Lock className="w-3 h-3" />
                    )}
                    {activePass.status === "ACTIVE" ? "ACTIVE (1-TIME)" : "VERIFIED & EXPIRED"}
                  </span>
                </div>

                <div>
                  <div className="font-serif-display text-2xl font-bold text-[#FFFFFF]">
                    {activePass.guestName}
                  </div>
                  <div className="text-[#FFFFFF]/70">
                    {activePass.bookingCode} • Bunk {activePass.bedCodes.join(", ")} • Registered:{" "}
                    {activePass.registeredDate}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 bg-[#061A19] p-3 border border-[#C9A45C]/25">
                  <div>
                    <span className="text-[#C9A45C] block">Schedule</span>
                    <span className="text-[#FFFFFF] font-semibold">
                      {activePass.checkInDate} → {activePass.checkOutDate}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#C9A45C] block">Balance Due</span>
                    <span className="text-[#E5C785] font-bold">
                      {formatInr(activePass.balanceAmount)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={activeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2 px-3 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-semibold flex items-center justify-center gap-1.5 transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Open Scanned Page
                  </a>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(activeUrl)}
                    className="py-2 px-3 border border-[#C9A45C]/35 bg-[#061A19] hover:border-[#FFFFFF] text-[#FFFFFF] font-semibold flex items-center gap-1.5 transition"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy URL
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="w-full py-12 text-center text-xs text-[#FFFFFF]/60">
              Select a customer and click Generate to preview their unique one-time QR verification pass.
            </div>
          )}
        </div>
      </div>

      {/* Issued One-Time QR History Table */}
      <div className="glass-panel overflow-hidden">
        <div className="px-4 py-3 border-b border-[#C9A45C]/25 text-xs font-bold text-[#C9A45C]">
          Issued One-Time QR Verification Passes ({snapshot.qrPasses?.length || 0})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#061A19] text-[#C9A45C] uppercase text-[10px] border-b border-[#C9A45C]/25">
              <tr>
                <th className="p-3">Customer</th>
                <th className="p-3">Booking / Bunk</th>
                <th className="p-3">Purpose</th>
                <th className="p-3">Registered Date</th>
                <th className="p-3">One-Time Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C9A45C]/15">
              {(snapshot.qrPasses || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-[#FFFFFF]/55">
                    No QR passes generated yet.
                  </td>
                </tr>
              ) : (
                (snapshot.qrPasses || []).map((q) => (
                  <tr key={q.id} className="hover:bg-[#0A2B29]/70 transition">
                    <td className="p-3 font-semibold text-[#FFFFFF]">{q.guestName}</td>
                    <td className="p-3 font-mono-code text-[#FFFFFF]/80">
                      {q.bookingCode} ({q.bedCodes.join(", ")})
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 bg-[#061A19] border border-[#C9A45C]/30 text-[#C9A45C] font-semibold">
                        {q.purpose}
                      </span>
                    </td>
                    <td className="p-3 text-[#FFFFFF]/70">{q.registeredDate}</td>
                    <td className="p-3">
                      {q.status === "ACTIVE" ? (
                        <span className="px-2 py-0.5 border border-[#C9A45C] bg-[#C9A45C]/15 text-[#C9A45C] font-semibold">
                          ACTIVE (Unused)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 border border-[#FFFFFF]/25 bg-[#061A19] text-[#FFFFFF]/65 font-semibold">
                          CONSUMED ({new Date(q.usedAt || q.createdAt).toLocaleTimeString("en-IN")})
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => setActivePass(q)}
                        className="text-[#C9A45C] hover:text-[#FFFFFF] font-semibold mr-3 transition"
                      >
                        View QR
                      </button>
                      <a
                        href={`/qr/${q.token}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#FFFFFF] hover:text-[#C9A45C] font-semibold transition"
                      >
                        Open ↗
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
