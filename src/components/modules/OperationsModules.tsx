"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  BedDouble,
  Box,
  CalendarPlus,
  CheckCircle2,
  CreditCard,
  Eye,
  FileText,
  Grid2x2,
  Lock,
  LogIn,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Unlock,
  Users,
} from "lucide-react";
import type {
  BedSnapshot,
  BookingSource,
  HostelSnapshot,
  IdType,
  PaymentMode,
  StaffRole,
} from "@/types/hostel";
import { Dormitory3DScene, STATUS_COLORS } from "@/components/Dormitory3DScene";
import type { PrintableDocPayload } from "@/components/PrintableDocumentModal";
import { addDays, formatInr, todayIso } from "@/lib/dates";

interface SharedModuleProps {
  snapshot: HostelSnapshot;
  activeRole: StaffRole;
  targetDate: string;
  onDateChange: (d: string) => void;
  selectedBedId?: string;
  reallocateFromBedCode?: string;
  onSelectBed: (bedSnap: BedSnapshot) => void;
  onSnapshotUpdate: (snap: HostelSnapshot, toast: string) => void;
  onOpenPreview: (payload: PrintableDocPayload) => void;
  onNavigateModule: (moduleKey: string) => void;
  highlightedGuestId?: string;
}

export function DashboardModule({
  snapshot,
  targetDate,
  onDateChange,
  selectedBedId,
  reallocateFromBedCode,
  onSelectBed,
  onOpenPreview,
  onNavigateModule,
}: SharedModuleProps) {
  const today = todayIso();
  const occupiedCount = snapshot.beds.filter(
    (b) => b.visualStatus === "OCCUPIED_MALE" || b.visualStatus === "OCCUPIED_FEMALE"
  ).length;
  const availableCount = snapshot.beds.filter((b) => b.visualStatus === "AVAILABLE").length;
  const reservedCount = snapshot.beds.filter((b) => b.visualStatus === "RESERVED").length;
  const cleaningCount = snapshot.beds.filter(
    (b) =>
      b.visualStatus === "CLEANING_PENDING" ||
      b.visualStatus === "CLEANING_IN_PROGRESS" ||
      b.visualStatus === "INSPECTION_PENDING"
  ).length;
  const maintCount = snapshot.beds.filter((b) => b.visualStatus === "MAINTENANCE_BLOCKED").length;
  const maleCount = snapshot.beds.filter((b) => b.visualStatus === "OCCUPIED_MALE").length;
  const femaleCount = snapshot.beds.filter((b) => b.visualStatus === "OCCUPIED_FEMALE").length;

  const arrivalsToday = snapshot.bookings.filter(
    (b) => b.checkInDate === targetDate && b.status !== "Cancelled"
  ).length;
  const departuresToday = snapshot.bookings.filter(
    (b) => b.checkOutDate === targetDate && b.status !== "Cancelled"
  ).length;
  const pendingExtensions = snapshot.extensions.filter((e) => e.status === "PENDING").length;
  const pendingPortalApprovals = snapshot.bookings.filter(
    (b) => b.selfCheckinStatus === "SUBMITTED"
  ).length;
  const outstandingTotal = snapshot.bookings
    .filter((b) => b.status !== "Cancelled")
    .reduce((sum, b) => sum + b.balanceAmount, 0);
  const dailyCollections = snapshot.payments
    .filter((p) => p.status === "CAPTURED" && p.paidAt.slice(0, 10) === today)
    .reduce((sum, p) => sum + p.amount, 0);
  const monthlyRevenue = snapshot.bookings
    .filter((b) => b.status !== "Cancelled")
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const sampleAdv = snapshot.receipts.find((r) => r.receiptNumber === "ADV-2026-0001") || snapshot.receipts[0];
  const sampleInv = snapshot.invoices[0];
  const samplePol = snapshot.policeReports[0];

  const kpis = [
    { label: "Total Beds", value: "16", sub: "2 Cabins × 4 Bunks", color: "text-white" },
    { label: "Occupied", value: String(occupiedCount), sub: `${maleCount}M / ${femaleCount}F Ratio`, color: "text-[#FFFFFF]" },
    { label: "Available", value: String(availableCount), sub: "Ready for booking", color: "text-[#C9A45C]" },
    { label: "Reserved", value: String(reservedCount), sub: "Upcoming arrivals", color: "text-[#E5C785]" },
    { label: "Cleaning / Insp.", value: String(cleaningCount), sub: "Housekeeping queue", color: "text-[#FFFFFF]/90" },
    { label: "Maintenance", value: String(maintCount), sub: "Blocked bunks", color: "text-[#C9A45C]" },
    { label: "Arrivals / Dep.", value: `${arrivalsToday} / ${departuresToday}`, sub: `On ${targetDate}`, color: "text-[#FFFFFF]" },
    { label: "Ext. / Portal Queue", value: `${pendingExtensions} / ${pendingPortalApprovals}`, sub: "Awaiting desk action", color: "text-[#E5C785]" },
    { label: "Outstanding Due", value: formatInr(outstandingTotal), sub: "Across active stays", color: "text-[#C9A45C]" },
    { label: "Daily Collections", value: formatInr(dailyCollections), sub: "Today's inflows", color: "text-[#FFFFFF]" },
    { label: "Monthly Revenue", value: formatInr(monthlyRevenue), sub: "Gross booked value", color: "text-white" },
  ];

  return (
    <div className="space-y-5">
      {/* Quick Printable Deliverable Triggers */}
      <div className="flex flex-wrap items-center justify-between gap-3 glass-panel px-4 py-3">
        <div>
          <h2 className="text-base font-bold text-[#FFFFFF]">
            Live Operations Control Center — {snapshot.hostel.name}
          </h2>
          <p className="text-xs text-[#FFFFFF]/65">
            Click any 3D bunk to manage guest allocation, transfer arcs, extensions, checkout, or maintenance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {sampleAdv && (
            <button
              type="button"
              onClick={() => onOpenPreview({ kind: "RECEIPT", doc: sampleAdv })}
              className="px-3 py-1.5 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] border border-[#C9A45C]/45 text-[#FFFFFF] text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <FileText className="w-3.5 h-3.5" /> Preview {sampleAdv.receiptNumber}
            </button>
          )}
          {sampleInv && (
            <button
              type="button"
              onClick={() => onOpenPreview({ kind: "INVOICE", doc: sampleInv })}
              className="px-3 py-1.5 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] border border-[#C9A45C]/45 text-[#C9A45C] text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <FileText className="w-3.5 h-3.5" /> Preview {sampleInv.invoiceNumber}
            </button>
          )}
          {samplePol && (
            <button
              type="button"
              onClick={() => onOpenPreview({ kind: "POLICE_REPORT", doc: samplePol })}
              className="px-3 py-1.5 bg-[#C9A45C] hover:bg-[#DFC07C] border border-[#C9A45C] text-[#06201F] text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Weekly Police Report
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 xl:grid-cols-11 gap-2.5">
        {kpis.map((k) => (
          <div key={k.label} className="glass-panel p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#C9A45C]/80 font-semibold truncate">
              {k.label}
            </div>
            <div className={`text-lg font-extrabold mt-1 ${k.color}`}>{k.value}</div>
            <div className="text-[10px] text-[#FFFFFF]/50 truncate">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Embedded Interactive 3D Dormitory Map */}
      <Dormitory3DScene
        beds={snapshot.beds}
        selectedBedId={selectedBedId}
        reallocateFromBedCode={reallocateFromBedCode}
        activeTransferArc={snapshot.activeTransferArc}
        targetDate={targetDate}
        onDateChange={onDateChange}
        onSelectBed={onSelectBed}
        heightClass="h-[380px] md:h-[520px]"
      />

      {/* Action Queues Below Map */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="glass-panel p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#C9A45C]" /> Self-Check-In Approvals ({pendingPortalApprovals})
            </h3>
            <button
              type="button"
              onClick={() => onNavigateModule("portal_monitor")}
              className="text-xs text-[#C9A45C] hover:text-[#FFFFFF] transition"
            >
              Open Queue
            </button>
          </div>
          {snapshot.bookings
            .filter((b) => b.selfCheckinStatus === "SUBMITTED")
            .map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between bg-[#061A19]/90 border border-[#C9A45C]/20 p-2.5 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#FFFFFF]">{b.primaryGuestName}</div>
                  <div className="text-[#FFFFFF]/60">
                    {b.bookingCode} • {b.source}
                  </div>
                </div>
                <span className="px-2 py-0.5 border border-[#C9A45C]/40 bg-[#C9A45C]/15 text-[#C9A45C] font-semibold">
                  Verify ID
                </span>
              </div>
            ))}
        </div>

        <div className="glass-panel p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#C9A45C]" /> Housekeeping Queue
            </h3>
            <button
              type="button"
              onClick={() => onNavigateModule("housekeeping")}
              className="text-xs text-[#C9A45C] hover:text-[#FFFFFF] transition"
            >
              Manage Board
            </button>
          </div>
          {snapshot.housekeepingTasks
            .filter((t) => t.status !== "CLEAN_READY")
            .slice(0, 3)
            .map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between bg-[#061A19]/90 border border-[#C9A45C]/20 p-2.5 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#FFFFFF]">Bed {t.bedCode}</div>
                  <div className="text-[#FFFFFF]/60">{t.assignedTo}</div>
                </div>
                <span className="px-2 py-0.5 border border-[#FFFFFF]/25 bg-[#0A2B29] text-[#FFFFFF] font-semibold">
                  {t.status.replace(/_/g, " ")}
                </span>
              </div>
            ))}
        </div>

        <div className="glass-panel p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#C9A45C]" /> Maintenance &amp; Extensions
            </h3>
            <button
              type="button"
              onClick={() => onNavigateModule("extensions")}
              className="text-xs text-[#C9A45C] hover:text-[#FFFFFF] transition"
            >
              Review
            </button>
          </div>
          {snapshot.maintenanceRecords
            .filter((m) => m.status !== "RESOLVED")
            .map((m) => (
              <div
                key={m.id}
                className="bg-[#061A19]/90 border border-[#C9A45C]/40 p-2.5 text-xs"
              >
                <div className="font-semibold text-[#C9A45C]">
                  {m.bedCode} — {m.category} ({m.ticketCode})
                </div>
                <div className="text-[#FFFFFF]/75 truncate">{m.description}</div>
              </div>
            ))}
          {snapshot.extensions
            .filter((e) => e.status === "PENDING")
            .map((e) => (
              <div
                key={e.id}
                className="bg-[#0A2B29] border border-[#C9A45C]/30 p-2.5 text-xs"
              >
                <div className="font-semibold text-[#E5C785]">
                  Extension Req: {e.guestName} ({e.assignedBedCode})
                </div>
                <div className="text-[#FFFFFF]/75">
                  +{e.extraNights} nights until {e.requestedEndDate} ({formatInr(e.extraCharge)})
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

export function InventoryModule({
  snapshot,
  targetDate,
  onDateChange,
  selectedBedId,
  reallocateFromBedCode,
  onSelectBed,
}: SharedModuleProps) {
  const [viewMode, setViewMode] = useState<"3D" | "2D">("3D");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 glass-panel p-4">
        <div>
          <h2 className="text-base font-bold text-[#FFFFFF]">
            Studio 02 — Spatial Dormitory &amp; Bed Inventory (2 Cabins × 8 Bunks = 16 Beds)
          </h2>
          <p className="text-xs text-[#FFFFFF]/65">
            Switch between the full-screen 3D interactive dormitory cutaway and the 2D matrix fallback.
          </p>
        </div>
        <div className="flex items-center gap-1.5 bg-[#061A19] p-1 border border-[#C9A45C]/30">
          <button
            type="button"
            onClick={() => setViewMode("3D")}
            className={`px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition ${
              viewMode === "3D" ? "bg-[#C9A45C] text-[#06201F]" : "text-[#FFFFFF]/70 hover:text-[#FFFFFF]"
            }`}
          >
            <Box className="w-3.5 h-3.5" /> 3D Dormitory View
          </button>
          <button
            type="button"
            onClick={() => setViewMode("2D")}
            className={`px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition ${
              viewMode === "2D" ? "bg-[#C9A45C] text-[#06201F]" : "text-[#FFFFFF]/70 hover:text-[#FFFFFF]"
            }`}
          >
            <Grid2x2 className="w-3.5 h-3.5" /> 2D Matrix Fallback
          </button>
        </div>
      </div>

      {viewMode === "3D" ? (
        <Dormitory3DScene
          beds={snapshot.beds}
          selectedBedId={selectedBedId}
          reallocateFromBedCode={reallocateFromBedCode}
          activeTransferArc={snapshot.activeTransferArc}
          targetDate={targetDate}
          onDateChange={onDateChange}
          onSelectBed={onSelectBed}
          heightClass="h-[420px] md:h-[680px]"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {snapshot.cabins.map((cabin) => (
            <div key={cabin.id} className="glass-panel p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#C9A45C]/20 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#FFFFFF]">{cabin.name}</h3>
                  <p className="text-xs text-[#FFFFFF]/60">
                    Code: {cabin.code} • Capacity: {cabin.capacity} • Rule: {cabin.genderRule}
                  </p>
                </div>
                <span className="text-xs font-mono px-2 py-1 border border-[#C9A45C]/30 bg-[#061A19] text-[#C9A45C]">
                  Date: {targetDate}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {snapshot.beds
                  .filter((b) => b.bed.cabinCode === cabin.code)
                  .map((b) => {
                    const meta = STATUS_COLORS[b.visualStatus];
                    return (
                      <button
                        key={b.bed.id}
                        type="button"
                        onClick={() => onSelectBed(b)}
                        className="text-left p-3 bg-[#061A19]/90 hover:bg-[#0A2B29] border border-[#C9A45C]/25 hover:border-[#C9A45C] transition space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm text-[#FFFFFF]">{b.bed.bedCode}</span>
                          <span className="text-[10px] px-2 py-0.5 border border-[#C9A45C]/40 bg-[#0A2B29] text-[#C9A45C] font-medium">
                            {meta.label}
                          </span>
                        </div>
                        <div className="text-xs text-[#FFFFFF]/80 truncate">
                          {b.guest ? b.guest.fullName : `${b.bed.level} Bunk • ${formatInr(b.bed.baseTariff)}`}
                        </div>
                        {b.booking && (
                          <div className="text-[11px] text-[#FFFFFF]/55 flex justify-between">
                            <span>{b.booking.bookingCode}</span>
                            <span>Out: {b.booking.checkOutDate}</span>
                          </div>
                        )}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function BookingsModule({ snapshot, onSnapshotUpdate }: SharedModuleProps) {
  const today = todayIso();
  const [search, setSearch] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [source, setSource] = useState<BookingSource>("MakeMyTrip");
  const [otaReference, setOtaReference] = useState("");
  const [checkInDate, setCheckInDate] = useState(today);
  const [checkOutDate, setCheckOutDate] = useState(addDays(today, 2));
  const [selectedBeds, setSelectedBeds] = useState<string[]>([]);
  const [guestName, setGuestName] = useState("");
  const [gender, setGender] = useState<"MALE" | "FEMALE">("MALE");
  const [mobile, setMobile] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [idType, setIdType] = useState<IdType>("AADHAAR");
  const [idNumber, setIdNumber] = useState("");
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("UPI");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return snapshot.bookings;
    return snapshot.bookings.filter(
      (b) =>
        b.bookingCode.toLowerCase().includes(q) ||
        b.primaryGuestName.toLowerCase().includes(q) ||
        b.source.toLowerCase().includes(q) ||
        (b.otaReference && b.otaReference.toLowerCase().includes(q))
    );
  }, [snapshot.bookings, search]);

  function toggleBedSelection(bedCode: string) {
    setSelectedBeds((prev) =>
      prev.includes(bedCode) ? prev.filter((x) => x !== bedCode) : [...prev, bedCode]
    );
  }

  async function handleCreateBooking(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source,
          otaReference: otaReference || undefined,
          checkInDate,
          checkOutDate,
          bedCodes: selectedBeds,
          advanceAmount: Number(advanceAmount) || 0,
          paymentMode,
          otaCollectionMode: source === "MakeMyTrip" || source === "Goibibo" ? "OTA_PREPAID" : "PAY_AT_PROPERTY",
          guest: {
            fullName: guestName,
            gender,
            mobile,
            addressLine: city ? `${city} Residence` : "Front Desk Registered",
            city: city || "Madurai",
            district: city || "Madurai",
            state: stateName || "Tamil Nadu",
            pinCode: "625003",
            idType,
            idNumber,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Failed to create booking");
      setShowNew(false);
      setGuestName("");
      setMobile("");
      setCity("");
      setStateName("");
      setIdNumber("");
      setAdvanceAmount("");
      setSelectedBeds([]);
      onSnapshotUpdate(data.snapshot, `Created booking ${data.booking.bookingCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error creating booking");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 glass-panel p-4">
        <div>
          <h2 className="text-base font-bold text-[#FFFFFF]">Studio 03 — Reservation Ledger</h2>
          <p className="text-xs text-[#FFFFFF]/65">
            Supports 8 booking sources, multi-bed group bookings, and row-level locked double-booking prevention.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#C9A45C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search HOST-ID, guest, OTA..."
              className="pl-8 pr-3 py-1.5 bg-[#061A19] border border-[#C9A45C]/30 text-xs text-[#FFFFFF] placeholder:text-[#FFFFFF]/40 focus:outline-none focus:border-[#C9A45C]"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowNew((s) => !s)}
            className="px-3.5 py-2 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold text-xs flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" /> New / Group Booking
          </button>
        </div>
      </div>

      {showNew && (
        <form onSubmit={handleCreateBooking} className="glass-panel p-5 space-y-4 text-xs">
          <div className="font-bold text-sm text-[#C9A45C]">
            Create Multi-Bed / Single Booking (Atomic Locked Allocation)
          </div>
          {error && (
            <div className="p-2.5 bg-[#061A19] border border-[#C9A45C] text-[#FFFFFF]">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as BookingSource)}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            >
              {["MakeMyTrip", "Goibibo", "Google/Direct", "Website", "WhatsApp", "Phone", "Walk-in", "Repeat"].map(
                (s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                )
              )}
            </select>
            <input
              placeholder="OTA Ref (optional)"
              value={otaReference}
              onChange={(e) => setOtaReference(e.target.value)}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            />
            <input
              type="date"
              value={checkInDate}
              onChange={(e) => setCheckInDate(e.target.value)}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            />
            <input
              type="date"
              value={checkOutDate}
              onChange={(e) => setCheckOutDate(e.target.value)}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              required
              placeholder="Primary Guest Full Name"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            />
            <input
              required
              placeholder="Mobile Number"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            />
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as "MALE" | "FEMALE")}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            >
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
            </select>
            <input
              placeholder="Advance Payment ₹"
              type="number"
              value={advanceAmount}
              onChange={(e) => setAdvanceAmount(e.target.value)}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              required
              placeholder="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            />
            <input
              required
              placeholder="State"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            />
            <select
              value={idType}
              onChange={(e) => setIdType(e.target.value as IdType)}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            >
              <option value="AADHAAR">Aadhaar</option>
              <option value="PASSPORT">Passport</option>
              <option value="VOTER_ID">Voter ID</option>
              <option value="DRIVING_LICENSE">Driving License</option>
            </select>
            <input
              required
              placeholder="ID Number (AES-256 encrypted)"
              value={idNumber}
              onChange={(e) => setIdNumber(e.target.value)}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF] font-mono-code"
            />
          </div>

          <div>
            <div className="text-[#C9A45C] font-semibold mb-2">
              Select Bunk Bed(s) — Multi-select for Group Bookings (try selecting an occupied bed to test DB lock rejection!):
            </div>
            <div className="flex flex-wrap gap-2">
              {snapshot.beds.map((b) => {
                const chosen = selectedBeds.includes(b.bed.bedCode);
                return (
                  <button
                    key={b.bed.id}
                    type="button"
                    onClick={() => toggleBedSelection(b.bed.bedCode)}
                    className={`px-2.5 py-1.5 border text-[11px] font-semibold transition ${
                      chosen
                        ? "bg-[#C9A45C] text-[#06201F] border-[#C9A45C]"
                        : "bg-[#061A19] text-[#FFFFFF]/80 border-[#C9A45C]/25 hover:border-[#C9A45C]"
                    }`}
                  >
                    {b.bed.bedCode} ({STATUS_COLORS[b.visualStatus].label})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            >
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="OTA Prepaid">OTA Prepaid</option>
              <option value="Payment Gateway">Payment Gateway</option>
            </select>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold transition"
            >
              {busy ? "Allocating..." : "Create Booking & Lock Beds"}
            </button>
          </div>
        </form>
      )}

      <div className="glass-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#061A19] text-[#C9A45C] uppercase text-[10px] border-b border-[#C9A45C]/25">
              <tr>
                <th className="p-3">Booking ID</th>
                <th className="p-3">Source</th>
                <th className="p-3">Guest</th>
                <th className="p-3">Dates &amp; Beds</th>
                <th className="p-3">Status</th>
                <th className="p-3">1-Time QR Verification</th>
                <th className="p-3 text-right">Total / Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C9A45C]/15">
              {filtered.map((b) => {
                const beds = snapshot.allocations
                  .filter((a) => a.bookingId === b.id && a.allocationState !== "CANCELLED")
                  .map((a) => a.bedCode)
                  .join(", ");
                return (
                  <tr key={b.id} className="hover:bg-[#0A2B29]/70 transition">
                    <td className="p-3 font-mono font-bold text-[#FFFFFF]">{b.bookingCode}</td>
                    <td className="p-3 text-[#FFFFFF]/85">
                      {b.source}
                      {b.otaReference && <div className="text-[10px] text-[#C9A45C]/75">{b.otaReference}</div>}
                    </td>
                    <td className="p-3">
                      <div className="font-semibold text-[#FFFFFF]">{b.primaryGuestName}</div>
                      <div className="text-[10px] text-[#FFFFFF]/60">{b.primaryMobile}</div>
                    </td>
                    <td className="p-3 text-[#FFFFFF]/80">
                      <div>
                        {b.checkInDate} → {b.checkOutDate} ({b.nights}n)
                      </div>
                      <div className="text-[10px] text-[#C9A45C] font-semibold">Beds: {beds || "—"}</div>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 border border-[#C9A45C]/30 bg-[#061A19] text-[#FFFFFF] font-semibold">
                        {b.status}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className="text-[#E5C785] font-medium">
                        {b.selfCheckinStatus}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="font-semibold text-[#FFFFFF]">{formatInr(b.totalAmount)}</div>
                      <div className={`text-[10px] ${b.balanceAmount > 0 ? "text-[#C9A45C]" : "text-[#FFFFFF]/70"}`}>
                        Due: {formatInr(b.balanceAmount)}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function GuestsModule({ snapshot, activeRole, highlightedGuestId }: SharedModuleProps) {
  const [decryptedIds, setDecryptedIds] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  async function handleDecrypt(guestId: string) {
    setError(null);
    const res = await fetch("/api/guests/decrypt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guestId,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setError(data.error);
      return;
    }
    setDecryptedIds((prev) => ({ ...prev, [guestId]: data.decryptedId }));
  }

  return (
    <div className="space-y-4">
      <div className="glass-panel p-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
            <Users className="w-4 h-4 text-[#C9A45C]" /> Studio 04 — Guest Master &amp; Encrypted ID Vault
          </h2>
          <p className="text-xs text-[#FFFFFF]/65">
            Permanent Guest IDs, AES-256-GCM encrypted Gov IDs (masked by default; decryption is RBAC-gated &amp; audited).
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-[#061A19] border border-[#C9A45C] p-3 text-xs text-[#FFFFFF]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {snapshot.guests.map((g) => {
          const isHighlighted = highlightedGuestId === g.id;
          const plainId = decryptedIds[g.id];
          return (
            <div
              key={g.id}
              className={`glass-panel p-4 space-y-3 border ${
                isHighlighted ? "border-[#C9A45C] ring-2 ring-[#C9A45C]/40" : "border-[#C9A45C]/25"
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-mono text-[#C9A45C]">{g.permanentGuestCode}</div>
                  <div className="text-sm font-bold text-[#FFFFFF]">{g.fullName}</div>
                  <div className="text-[11px] text-[#FFFFFF]/60">
                    {g.gender} • {g.nationality} • {g.totalStays} Stays
                  </div>
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 font-semibold border ${
                    g.verificationStatus === "VERIFIED"
                      ? "bg-[#C9A45C] text-[#06201F] border-[#C9A45C]"
                      : "bg-[#061A19] text-[#C9A45C] border-[#C9A45C]/40"
                  }`}
                >
                  {g.verificationStatus}
                </span>
              </div>

              <div className="text-xs text-[#FFFFFF]/80 space-y-1">
                <div>Mobile: {g.mobile}</div>
                <div className="text-[#FFFFFF]/60">
                  {g.addressLine}, {g.city}, {g.district}, {g.state} - {g.pinCode}
                </div>
              </div>

              <div className="flex items-center justify-between bg-[#061A19] border border-[#C9A45C]/25 px-3 py-2 text-xs">
                <div>
                  <span className="text-[10px] text-[#C9A45C] block">{g.idType}</span>
                  <span className="font-mono font-semibold text-[#FFFFFF]">
                    {plainId || g.idNumberMasked}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    plainId
                      ? setDecryptedIds((p) => {
                          const copy = { ...p };
                          delete copy[g.id];
                          return copy;
                        })
                      : handleDecrypt(g.id)
                  }
                  className="px-2.5 py-1 border border-[#C9A45C]/40 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] text-[#FFFFFF] text-[11px] font-semibold flex items-center gap-1 transition"
                >
                  {plainId ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  {plainId ? "Mask" : "Decrypt"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PortalMonitorModule({ snapshot, onSnapshotUpdate }: SharedModuleProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const queue = snapshot.bookings.filter((b) => b.selfCheckinStatus === "SUBMITTED");

  async function approvePortalCheckin(bookingId: string, name: string) {
    setBusyId(bookingId);
    try {
      const res = await fetch("/api/beds/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CHECKIN", bookingId }),
      });
      const data = await res.json();
      if (data.ok) {
        onSnapshotUpdate(data.snapshot, `Verified ID & checked in ${name}`);
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#FFFFFF]">
            Studio 05 — Arrival &amp; Verification Queue
          </h2>
          <p className="text-xs text-[#FFFFFF]/65">
            Live queue of guests who submitted digital registration, Gov ID &amp; signature via PWA.
          </p>
        </div>
        <span className="px-3.5 py-2 bg-[#0A2624] border border-[#C9A45C]/40 text-[#E5C785] text-xs font-semibold">
          Reception Verification Queue
        </span>
      </div>

      {queue.length === 0 ? (
        <div className="glass-panel p-8 text-center text-sm text-[#FFFFFF]/60">
          All submitted self-check-ins have been verified and approved.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {queue.map((b) => {
            const guest = snapshot.guests.find((g) => g.id === b.primaryGuestId);
            const allocs = snapshot.allocations.filter(
              (a) => a.bookingId === b.id && a.allocationState === "RESERVED"
            );
            return (
              <div key={b.id} className="glass-panel p-5 space-y-3 border border-[#C9A45C]/45">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-mono text-[#C9A45C]">{b.bookingCode}</div>
                    <div className="text-base font-bold text-[#FFFFFF]">{b.primaryGuestName}</div>
                    <div className="text-xs text-[#FFFFFF]/60">
                      {b.source} • Beds: {allocs.map((a) => a.bedCode).join(", ")}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 border border-[#C9A45C]/40 bg-[#C9A45C]/15 text-[#E5C785] text-[11px] font-bold">
                    Awaiting Physical ID Check
                  </span>
                </div>

                {guest && (
                  <div className="bg-[#061A19] border border-[#C9A45C]/25 p-3 text-xs space-y-1 text-[#FFFFFF]/80">
                    <div>
                      <span className="text-[#C9A45C]">ID Uploaded:</span> {guest.idType} ({guest.idNumberMasked}) —{" "}
                      <span className="text-[#FFFFFF]">{guest.documentFileName}</span>
                    </div>
                    <div>
                      <span className="text-[#C9A45C]">Address:</span> {guest.addressLine}, {guest.city},{" "}
                      {guest.state} - {guest.pinCode}
                    </div>
                    <div>
                      <span className="text-[#C9A45C]">Digital Signature:</span>{" "}
                      <span className="italic text-[#FFFFFF]">{b.digitalSignature || guest.fullName}</span> (Rules Accepted)
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <div className="text-xs text-[#FFFFFF]/80">
                    Balance Due:{" "}
                    <span className="font-bold text-[#C9A45C]">{formatInr(b.balanceAmount)}</span>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === b.id}
                    onClick={() => approvePortalCheckin(b.id, b.primaryGuestName)}
                    className="px-4 py-2 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold text-xs flex items-center gap-1.5 transition"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {busyId === b.id ? "Checking in..." : "Verify ID & Approve Check-in"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function CheckinCheckoutModule({ snapshot, onSnapshotUpdate }: SharedModuleProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const arrivals = snapshot.bookings.filter(
    (b) => b.status === "Confirmed" || b.status === "Partially Paid"
  );
  const inHouse = snapshot.bookings.filter((b) => b.status === "Checked-in");

  async function runAction(action: "CHECKIN" | "CHECKOUT", bookingId: string, label: string) {
    setBusyId(bookingId);
    try {
      const res = await fetch("/api/beds/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, bookingId, settleBalanceMode: "UPI" }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error);
      onSnapshotUpdate(data.snapshot, label);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Operation failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="glass-panel p-4">
        <h2 className="text-base font-bold text-[#FFFFFF]">Studio 06 — Check-In / Check-Out Desk</h2>
        <p className="text-xs text-[#FFFFFF]/65">
          Checkout automatically settles balance, generates immutable GST Tax Invoice, releases future bed allocations, and locks the bed for Housekeeping.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel p-4 space-y-3">
          <h3 className="text-sm font-bold text-[#C9A45C] flex items-center gap-2">
            <LogIn className="w-4 h-4" /> Ready for Check-in ({arrivals.length})
          </h3>
          {arrivals.map((b) => {
            const beds = snapshot.allocations
              .filter((a) => a.bookingId === b.id && a.allocationState === "RESERVED")
              .map((a) => a.bedCode)
              .join(", ");
            return (
              <div
                key={b.id}
                className="flex items-center justify-between bg-[#061A19] border border-[#C9A45C]/25 p-3 text-xs"
              >
                <div>
                  <div className="font-bold text-[#FFFFFF]">
                    {b.primaryGuestName} <span className="font-mono text-[#FFFFFF]/55">({b.bookingCode})</span>
                  </div>
                  <div className="text-[#FFFFFF]/65">
                    {b.checkInDate} → {b.checkOutDate} • Beds: <span className="text-[#C9A45C]">{beds}</span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyId === b.id}
                  onClick={() => runAction("CHECKIN", b.id, `Checked in ${b.primaryGuestName}`)}
                  className="px-3 py-1.5 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold transition"
                >
                  Check In
                </button>
              </div>
            );
          })}
        </div>

        <div className="glass-panel p-4 space-y-3">
          <h3 className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
            <LogOut className="w-4 h-4 text-[#C9A45C]" /> In-House Guests — Quick Checkout ({inHouse.length})
          </h3>
          {inHouse.map((b) => {
            const beds = snapshot.allocations
              .filter((a) => a.bookingId === b.id && a.allocationState === "ACTIVE")
              .map((a) => a.bedCode)
              .join(", ");
            return (
              <div
                key={b.id}
                className="flex items-center justify-between bg-[#061A19] border border-[#C9A45C]/25 p-3 text-xs"
              >
                <div>
                  <div className="font-bold text-[#FFFFFF]">
                    {b.primaryGuestName} <span className="font-mono text-[#FFFFFF]/55">({b.bookingCode})</span>
                  </div>
                  <div className="text-[#FFFFFF]/65">
                    Out: {b.checkOutDate} • Beds: <span className="text-[#FFFFFF]">{beds}</span> • Due:{" "}
                    <span className="text-[#C9A45C]">{formatInr(b.balanceAmount)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyId === b.id}
                  onClick={() =>
                    runAction("CHECKOUT", b.id, `Checked out ${b.primaryGuestName} & generated GST Invoice`)
                  }
                  className="px-3 py-1.5 border border-[#C9A45C] bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] text-[#FFFFFF] font-bold transition"
                >
                  Settle &amp; Checkout
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function ExtensionsAndTransfersModule({ snapshot, onSnapshotUpdate }: SharedModuleProps) {
  const [bookingId, setBookingId] = useState(
    snapshot.bookings.find((b) => b.status === "Checked-in")?.id || ""
  );
  const [fromBedCode, setFromBedCode] = useState("C1-U1");
  const [toBedCode, setToBedCode] = useState("C1-U3");
  const [reason, setReason] = useState("Guest requested lower/quieter bunk");
  const [busy, setBusy] = useState(false);

  async function handleApproveExtension(extensionId: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/beds/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "APPROVE_EXTENSION", extensionId }),
      });
      const data = await res.json();
      if (data.ok) onSnapshotUpdate(data.snapshot, "Stay extension approved & tariff recalculated");
    } finally {
      setBusy(false);
    }
  }

  async function handleManualReallocate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/beds/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REALLOCATE",
          bookingId,
          fromBedCode,
          toBedCode,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error);
      onSnapshotUpdate(data.snapshot, `Transferred ${fromBedCode} → ${toBedCode} (see 3D transfer arc!)`);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Transfer failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="glass-panel p-4">
        <h2 className="text-base font-bold text-[#FFFFFF]">
          Studio 08 — Stay Extension &amp; Bed Reallocation Atelier
        </h2>
        <p className="text-xs text-[#FFFFFF]/65">
          Extends stays under original HOST-XXX Booking ID, checks same-bed availability first, logs bed_transfers, and renders live 3D transfer arcs.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel p-4 space-y-3">
          <h3 className="text-sm font-bold text-[#C9A45C] flex items-center gap-2">
            <CalendarPlus className="w-4 h-4" /> Stay Extension Requests
          </h3>
          {snapshot.extensions.map((ext) => (
            <div key={ext.id} className="bg-[#061A19] border border-[#C9A45C]/25 p-3 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="font-bold text-[#FFFFFF]">
                  {ext.guestName} ({ext.bookingCode})
                </span>
                <span className="px-2 py-0.5 border border-[#C9A45C]/40 bg-[#0A2B29] text-[#C9A45C] font-semibold">
                  {ext.status}
                </span>
              </div>
              <div className="text-[#FFFFFF]/80">
                {ext.previousEndDate} → {ext.requestedEndDate} (+{ext.extraNights} nights •{" "}
                {formatInr(ext.extraCharge)})
              </div>
              <div className="text-[#FFFFFF]/65">
                Same bed ({ext.assignedBedCode}) available:{" "}
                <span className="text-[#C9A45C] font-semibold">{ext.sameBedAvailable ? "YES" : "NO"}</span>
              </div>
              {ext.status === "PENDING" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleApproveExtension(ext.id)}
                  className="px-3 py-1.5 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold transition"
                >
                  Approve &amp; Recalculate Charges
                </button>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={handleManualReallocate} className="glass-panel p-4 space-y-3 text-xs">
          <h3 className="text-sm font-bold text-[#FFFFFF] flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-[#C9A45C]" /> Bed Reallocation (Triggers 3D Transfer Arc)
          </h3>
          <select
            value={bookingId}
            onChange={(e) => {
              const id = e.target.value;
              setBookingId(id);
              const alloc = snapshot.allocations.find(
                (a) => a.bookingId === id && (a.allocationState === "ACTIVE" || a.allocationState === "RESERVED")
              );
              if (alloc) setFromBedCode(alloc.bedCode);
            }}
            className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
          >
            {snapshot.bookings
              .filter((b) => b.status === "Checked-in" || b.status === "Confirmed")
              .map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bookingCode} — {b.primaryGuestName}
                </option>
              ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              value={fromBedCode}
              onChange={(e) => setFromBedCode(e.target.value)}
              placeholder="From Bed (e.g. C1-U1)"
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            />
            <select
              value={toBedCode}
              onChange={(e) => setToBedCode(e.target.value)}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            >
              {snapshot.beds
                .filter((b) => b.visualStatus === "AVAILABLE")
                .map((b) => (
                  <option key={b.bed.id} value={b.bed.bedCode}>
                    Target: {b.bed.bedCode}
                  </option>
                ))}
            </select>
          </div>
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for transfer"
            className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold transition"
          >
            Execute Reallocation &amp; Animate 3D Arc
          </button>

          <div className="pt-2 border-t border-[#C9A45C]/20 space-y-1.5">
            <div className="font-semibold text-[#C9A45C]">Recent Bed Transfer Log (`bed_transfers`)</div>
            {snapshot.transfers.map((t) => (
              <div key={t.id} className="text-[#FFFFFF]/65">
                <span className="text-[#FFFFFF] font-semibold">
                  {t.fromBedCode} → {t.toBedCode}
                </span>{" "}
                • {t.guestName} ({t.bookingCode}) — {t.reason}
              </div>
            ))}
          </div>
        </form>
      </div>
    </div>
  );
}
