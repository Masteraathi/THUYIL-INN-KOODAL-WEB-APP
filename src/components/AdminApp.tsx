"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  BarChart3,
  BedDouble,
  Bell,
  Calculator,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileCheck,
  LayoutDashboard,
  LogIn,
  LogOut,
  Moon,
  Plus,
  QrCode,
  Receipt,
  Shield,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Sun,
  Users,
  Wrench,
} from "lucide-react";
import type { StaffSession } from "@/lib/auth";
import type { BedSnapshot, HostelSnapshot } from "@/types/hostel";
import { BedActionDrawer } from "@/components/BedActionDrawer";
import {
  PrintableDocumentModal,
  type PrintableDocPayload,
} from "@/components/PrintableDocumentModal";
import {
  BookingsModule,
  CheckinCheckoutModule,
  DashboardModule,
  ExtensionsAndTransfersModule,
  GuestsModule,
  InventoryModule,
  PortalMonitorModule,
} from "@/components/modules/OperationsModules";
import {
  AccountsModule,
  InvoicesModule,
  PaymentsModule,
  ReceiptsModule,
} from "@/components/modules/FinanceModules";
import {
  HousekeepingModule,
  MaintenanceModule,
  NotificationsModule,
  PoliceRegistrationModule,
  ReportsModule,
  StaffPermissionsModule,
} from "@/components/modules/ComplianceAndOpsModules";
import { QrPassModule } from "@/components/modules/QrPassModule";
import { SiteFooter } from "@/components/SiteFooter";
import { todayIso } from "@/lib/dates";

interface StudioItem {
  key: string;
  code: string;
  label: string;
  tagline: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STUDIO_CATALOG: StudioItem[] = [
  {
    key: "dashboard",
    code: "01",
    label: "Command Studio",
    tagline: "Live Occupancy Telemetry & 3D Spatial Overview",
    group: "Core Studios",
    icon: LayoutDashboard,
  },
  {
    key: "inventory",
    code: "02",
    label: "3D Spatial Floorplan",
    tagline: "Peps / Wakefit Bunk Cutaway & Matrix Inventory",
    group: "Core Studios",
    icon: BedDouble,
  },
  {
    key: "bookings",
    code: "03",
    label: "Reservation Ledger",
    tagline: "Multi-Source Bookings & Locked Allocation",
    group: "Core Studios",
    icon: CalendarCheck,
  },
  {
    key: "guests",
    code: "04",
    label: "Guest Vault",
    tagline: "Permanent Profiles & AES-256 Encrypted IDs",
    group: "Arrival & QR",
    icon: Users,
  },
  {
    key: "portal_monitor",
    code: "05",
    label: "Arrival Queue",
    tagline: "Pre-Arrival Submissions & Physical Verification",
    group: "Arrival & QR",
    icon: Smartphone,
  },
  {
    key: "checkin_checkout",
    code: "06",
    label: "Check-In & Out Desk",
    tagline: "Guided Arrival, Settlement & Turnover Triggers",
    group: "Arrival & QR",
    icon: LogIn,
  },
  {
    key: "qr_passes",
    code: "07",
    label: "One-Time QR Concierge",
    tagline: "Single-Use Cryptographic Check-In / Out Passes",
    group: "Arrival & QR",
    icon: QrCode,
  },
  {
    key: "extensions",
    code: "08",
    label: "Extensions & Transfers",
    tagline: "Stay Continuations & 3D Arc Reallocation",
    group: "Arrival & QR",
    icon: CalendarPlus,
  },
  {
    key: "payments",
    code: "09",
    label: "Payment Treasury",
    tagline: "Direct Collections vs. OTA Escrow Settlements",
    group: "Treasury & Folio",
    icon: CreditCard,
  },
  {
    key: "receipts",
    code: "10",
    label: "Receipt Folio",
    tagline: "ADV / PAY Vouchers & Printable PDF Previews",
    group: "Treasury & Folio",
    icon: Receipt,
  },
  {
    key: "invoices",
    code: "11",
    label: "GST Invoice Archive",
    tagline: "Immutable Tax Invoices, Credit Notes & Refunds",
    group: "Treasury & Folio",
    icon: FileCheck,
  },
  {
    key: "accounts",
    code: "12",
    label: "Shift Cash Register",
    tagline: "Opening Balance, Expenses & Reconciliation",
    group: "Treasury & Folio",
    icon: Calculator,
  },
  {
    key: "housekeeping",
    code: "13",
    label: "Housekeeping Wing",
    tagline: "3D-Linked Cleaning & Inspection Kanban",
    group: "Facility Wings",
    icon: Sparkles,
  },
  {
    key: "maintenance",
    code: "14",
    label: "Maintenance Wing",
    tagline: "Defect Tickets & Immediate 3D Bunk Locking",
    group: "Facility Wings",
    icon: Wrench,
  },
  {
    key: "notifications",
    code: "15",
    label: "Dispatch Center",
    tagline: "WhatsApp, SMS, Email & Desk Alerts",
    group: "Facility Wings",
    icon: Bell,
  },
  {
    key: "reports",
    code: "16",
    label: "Analytics Folio",
    tagline: "22 Operational & Financial Exports (PDF / XLSX)",
    group: "Compliance",
    icon: BarChart3,
  },
  {
    key: "staff",
    code: "17",
    label: "Staff & Access Matrix",
    tagline: "Admin-Password-Protected User Editor & RBAC",
    group: "Compliance",
    icon: Shield,
  },
  {
    key: "police_reports",
    code: "18",
    label: "Police Compliance Register",
    tagline: "Subramaniapuram Date-Overlap Statutory Ledger",
    group: "Compliance",
    icon: ShieldAlert,
  },
];

export function AdminApp({
  initialSnapshot,
  session,
  onSignedOut,
}: {
  initialSnapshot: HostelSnapshot;
  session: StaffSession;
  onSignedOut?: () => void;
}) {
  const [snapshot, setSnapshot] = useState<HostelSnapshot>(initialSnapshot);
  const [activeKey, setActiveKey] = useState<string>("dashboard");
  const [direction, setDirection] = useState<1 | -1>(1);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [targetDate, setTargetDate] = useState<string>(initialSnapshot.targetDate || todayIso());
  const [selectedBedId, setSelectedBedId] = useState<string | undefined>(undefined);
  const [reallocateCtx, setReallocateCtx] = useState<{
    bookingId: string;
    fromBedCode: string;
  } | null>(null);
  const [previewPayload, setPreviewPayload] = useState<PrintableDocPayload | null>(null);
  const [highlightedGuestId, setHighlightedGuestId] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);
  const [perforatedGrid, setPerforatedGrid] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const scrollLockRef = useRef<number>(0);

  const activeRole = session.roleName;

  const permittedStudios = useMemo(() => {
    return STUDIO_CATALOG.filter((item) => {
      const perm = snapshot.permissions.find(
        (p) => p.roleName === activeRole && p.moduleKey === item.key
      );
      return perm ? perm.canView : true;
    });
  }, [snapshot.permissions, activeRole]);

  const activeIndex = Math.max(
    0,
    permittedStudios.findIndex((s) => s.key === activeKey)
  );
  const activeStudio = permittedStudios[activeIndex] || permittedStudios[0];
  const prevStudio = activeIndex > 0 ? permittedStudios[activeIndex - 1] : null;
  const nextStudio =
    activeIndex < permittedStudios.length - 1 ? permittedStudios[activeIndex + 1] : null;

  const groupedStudios = useMemo(() => {
    const groups = new Map<string, StudioItem[]>();
    for (const s of permittedStudios) {
      const arr = groups.get(s.group) || [];
      arr.push(s);
      groups.set(s.group, arr);
    }
    return Array.from(groups.entries());
  }, [permittedStudios]);

  const navigateToStudio = useCallback(
    (key: string) => {
      const targetIdx = permittedStudios.findIndex((s) => s.key === key);
      if (targetIdx === -1 || key === activeKey) return;
      setDirection(targetIdx > activeIndex ? 1 : -1);
      setActiveKey(key);
      setDropdownOpen(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [permittedStudios, activeKey, activeIndex]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4500);
  }, []);

  const refreshSnapshot = useCallback(
    async (dateOverride?: string) => {
      const d = dateOverride ?? targetDate;
      const res = await fetch(`/api/snapshot?date=${encodeURIComponent(d)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setSnapshot(data);
      }
    },
    [targetDate]
  );

  useEffect(() => {
    refreshSnapshot(targetDate);
  }, [targetDate, refreshSnapshot]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // Scroll-to-change studio at page boundaries
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.closest("canvas") ||
        target?.closest("[data-scroll-lock='true']") ||
        selectedBedId ||
        previewPayload ||
        dropdownOpen
      ) {
        return;
      }

      const now = Date.now();
      if (now - scrollLockRef.current < 750) return;

      const atBottom =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 14;
      const atTop = window.scrollY <= 8;

      if (e.deltaY > 24 && atBottom && nextStudio) {
        scrollLockRef.current = now;
        navigateToStudio(nextStudio.key);
      } else if (e.deltaY < -24 && atTop && prevStudio) {
        scrollLockRef.current = now;
        navigateToStudio(prevStudio.key);
      }
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    return () => window.removeEventListener("wheel", onWheel);
  }, [nextStudio, prevStudio, navigateToStudio, selectedBedId, previewPayload, dropdownOpen]);

  useEffect(() => {
    const es = new EventSource("/api/events");
    es.onmessage = (evt) => {
      try {
        const parsed = JSON.parse(evt.data);
        if (parsed.type && parsed.type !== "CONNECTED") {
          refreshSnapshot();
        }
      } catch {
        // ignore
      }
    };
    return () => es.close();
  }, [refreshSnapshot]);

  async function handleSelectBed(bedSnap: BedSnapshot) {
    if (reallocateCtx) {
      if (bedSnap.visualStatus !== "AVAILABLE") {
        showToast(
          `Cannot transfer to ${bedSnap.bed.bedCode} (${bedSnap.visualStatus}). Pick an AVAILABLE bed.`
        );
        return;
      }
      try {
        const res = await fetch("/api/beds/actions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "REALLOCATE",
            bookingId: reallocateCtx.bookingId,
            fromBedCode: reallocateCtx.fromBedCode,
            toBedCode: bedSnap.bed.bedCode,
            reason: "3D Floorplan Click Reallocation",
            targetDate,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error);
        setSnapshot(data.snapshot);
        showToast(`Transferred ${reallocateCtx.fromBedCode} → ${bedSnap.bed.bedCode}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Transfer failed");
      } finally {
        setReallocateCtx(null);
      }
      return;
    }

    setSelectedBedId(bedSnap.bed.id);
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    if (onSignedOut) {
      onSignedOut();
    } else {
      window.location.href = "/login";
    }
  }

  const selectedBedSnap = selectedBedId
    ? snapshot.beds.find((b) => b.bed.id === selectedBedId) || null
    : null;

  const sharedProps = {
    snapshot,
    activeRole,
    targetDate,
    onDateChange: setTargetDate,
    selectedBedId,
    reallocateFromBedCode: reallocateCtx?.fromBedCode,
    onSelectBed: handleSelectBed,
    onSnapshotUpdate: (snap: HostelSnapshot, msg: string) => {
      setSnapshot(snap);
      showToast(msg);
    },
    onOpenPreview: setPreviewPayload,
    onNavigateModule: navigateToStudio,
    highlightedGuestId,
  };

  const ActiveIcon = activeStudio?.icon || LayoutDashboard;

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-300 text-[#FFFFFF] ${
        perforatedGrid ? "arch-perforated-teal" : "bg-[#06201F] arch-cols-teal"
      }`}
    >
      {/* Top 5-Column Architectural Header (No Sidebar — Dropdown List Navigation) */}
      <header className="sticky top-0 z-40 border-b border-[#C9A45C]/30 bg-[#06201F]/95 backdrop-blur-md px-4 md:px-8 py-3">
        <div className="max-w-[1520px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Left: + Emblem + Property */}
          <div className="flex items-center gap-3">
            <Plus className="w-4 h-4 stroke-[1.75] text-[#C9A45C]" />
            <div>
              <div className="text-sm sm:text-base font-medium tracking-[-0.02em] leading-none text-[#FFFFFF]">
                {snapshot.hostel.name}
              </div>
              <div className="flex items-center gap-2 text-[10px] text-[#C9A45C] mt-0.5">
                <span>Madakkulam · Madurai</span>
                <span className="inline-flex items-center gap-1 text-[#FFFFFF]/80">
                  <Activity className="w-2.5 h-2.5 text-[#C9A45C]" /> Live
                </span>
              </div>
            </div>
          </div>

          {/* Center: Dropdown Studio Selector + Step Arrows */}
          <div
            ref={dropdownRef}
            className="relative flex items-center gap-1.5 order-3 lg:order-2 w-full lg:w-auto justify-center"
          >
            <button
              type="button"
              disabled={!prevStudio}
              onClick={() => prevStudio && navigateToStudio(prevStudio.key)}
              className="p-2 border border-[#C9A45C]/35 text-[#C9A45C] hover:bg-[#0A2B29] hover:text-[#FFFFFF] disabled:opacity-25 transition"
              title={prevStudio ? `Previous: ${prevStudio.label}` : "First Chapter"}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setDropdownOpen((o) => !o)}
              data-cursor="CHAPTER"
              className="flex-1 lg:flex-initial min-w-[260px] sm:min-w-[340px] flex items-center justify-between gap-3 px-4 py-2 border border-[#C9A45C]/50 bg-[#0A2B29] text-[#FFFFFF] text-xs font-medium transition hover:border-[#FFFFFF]"
            >
              <span className="flex items-center gap-2.5 truncate">
                <ActiveIcon className="w-3.5 h-3.5 shrink-0 text-[#C9A45C]" />
                <span className="font-mono-code text-[#C9A45C]">{activeStudio?.code}</span>
                <span className="truncate">{activeStudio?.label}</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#C9A45C] transition-transform ${
                  dropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <button
              type="button"
              disabled={!nextStudio}
              onClick={() => nextStudio && navigateToStudio(nextStudio.key)}
              className="p-2 border border-[#C9A45C]/35 text-[#C9A45C] hover:bg-[#0A2B29] hover:text-[#FFFFFF] disabled:opacity-25 transition"
              title={nextStudio ? `Next: ${nextStudio.label}` : "Final Chapter"}
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Dropdown Panel */}
            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  data-scroll-lock="true"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[340px] sm:w-[440px] max-h-[72vh] overflow-y-auto bg-[#06201F] text-[#FFFFFF] border border-[#C9A45C]/55 shadow-2xl p-3 z-50 space-y-3"
                >
                  <div className="px-2 pb-2 border-b border-[#C9A45C]/25 flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[#C9A45C]">
                    <span>Authorized Studios ({permittedStudios.length})</span>
                    <span>{activeRole.replace("_", " / ")}</span>
                  </div>

                  {groupedStudios.map(([groupName, items]) => (
                    <div key={groupName} className="space-y-1">
                      <div className="px-2 text-[10px] font-medium uppercase tracking-[0.18em] text-[#C9A45C]/75">
                        {groupName}
                      </div>
                      <div className="grid grid-cols-1 gap-0.5">
                        {items.map((item) => {
                          const Icon = item.icon;
                          const isActive = item.key === activeStudio?.key;
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => navigateToStudio(item.key)}
                              className={`w-full text-left px-3 py-2 flex items-center gap-3 transition ${
                                isActive
                                  ? "bg-[#C9A45C] text-[#06201F]"
                                  : "hover:bg-[#0A2B29] text-[#FFFFFF]"
                              }`}
                            >
                              <Icon
                                className={`w-4 h-4 shrink-0 ${
                                  isActive ? "text-[#06201F]" : "text-[#C9A45C]"
                                }`}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-medium flex items-center gap-2">
                                  <span
                                    className={`font-mono-code ${
                                      isActive ? "text-[#06201F]" : "text-[#C9A45C]"
                                    }`}
                                  >
                                    {item.code}
                                  </span>
                                  <span>{item.label}</span>
                                </div>
                                <div
                                  className={`text-[10px] truncate ${
                                    isActive ? "text-[#06201F]/75" : "text-[#FFFFFF]/60"
                                  }`}
                                >
                                  {item.tagline}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right: Session Identity, Blueprint Grid Toggle, Sign Out */}
          <div className="flex items-center gap-2 order-2 lg:order-3">
            {reallocateCtx && (
              <button
                type="button"
                onClick={() => setReallocateCtx(null)}
                className="px-3 py-1.5 bg-[#C9A45C] text-[#06201F] font-semibold text-xs"
              >
                Cancel Reallocate ({reallocateCtx.fromBedCode})
              </button>
            )}

            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 border border-[#C9A45C]/35 bg-[#0A2B29] text-xs">
              <span className="font-medium text-[#FFFFFF]">{session.fullName}</span>
              <span className="font-mono-code text-[10px] text-[#C9A45C]">
                {session.roleName.replace("_", "/")}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setPerforatedGrid((g) => !g)}
              className="p-2 border border-[#C9A45C]/35 bg-[#0A2B29] text-[#C9A45C] hover:border-[#FFFFFF] hover:text-[#FFFFFF] transition"
              title="Toggle Blueprint Columns / Perforated Architectural Texture"
            >
              {perforatedGrid ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="px-3 py-1.5 border border-[#C9A45C]/45 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] text-[#FFFFFF] text-xs font-medium flex items-center gap-1.5 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Switch Role</span>
            </button>
          </div>
        </div>
      </header>

      {/* Right-Edge Minimal Chapter Tick Rail */}
      <div className="hidden xl:flex fixed right-4 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-1.5 no-print">
        {permittedStudios.map((item) => {
          const active = item.key === activeStudio?.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => navigateToStudio(item.key)}
              title={`${item.code} · ${item.label}`}
              className="group flex items-center gap-2 py-0.5"
            >
              <span
                className={`text-[9px] font-mono-code transition-opacity ${
                  active
                    ? "opacity-100 font-bold text-[#C9A45C]"
                    : "opacity-0 group-hover:opacity-100 text-[#FFFFFF]/75"
                }`}
              >
                {item.code} {item.label}
              </span>
              <span
                className={`block h-[1.5px] transition-all ${
                  active
                    ? "w-7 bg-[#C9A45C]"
                    : "w-3 bg-[#C9A45C]/35 group-hover:w-5 group-hover:bg-[#FFFFFF]"
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Main Architectural Stage with Santal-Style Clip-Mask & Gold Hairline Wipe */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 md:px-10 py-6 md:py-8">
        <motion.div
          key={`hdr-${activeStudio?.key}`}
          initial={{ opacity: 0, y: direction * 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mb-6 pb-4 border-b border-[#C9A45C]/30 flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <div className="font-mono-code text-[10px] uppercase tracking-[0.24em] text-[#C9A45C]">
              {activeStudio?.code} / {String(permittedStudios.length).padStart(2, "0")} ·{" "}
              {activeStudio?.group}
            </div>
            <h1 className="text-3xl sm:text-5xl font-normal tracking-[-0.04em] mt-1 text-[#FFFFFF]">
              {activeStudio?.label}
            </h1>
            <p className="text-xs text-[#FFFFFF]/70 mt-1">{activeStudio?.tagline}</p>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            {prevStudio && (
              <button
                type="button"
                onClick={() => navigateToStudio(prevStudio.key)}
                className="px-3 py-1.5 border border-[#C9A45C]/35 bg-[#0A2B29] hover:border-[#FFFFFF] text-[#FFFFFF] inline-flex items-center gap-1 transition"
              >
                <ArrowUp className="w-3 h-3 text-[#C9A45C]" /> {prevStudio.code}
              </button>
            )}
            {nextStudio && (
              <button
                type="button"
                onClick={() => navigateToStudio(nextStudio.key)}
                className="px-3 py-1.5 border border-[#C9A45C] bg-[#C9A45C] text-[#06201F] hover:bg-[#DFC07C] inline-flex items-center gap-1 font-semibold transition"
              >
                Scroll / Next: {nextStudio.code} {nextStudio.label}{" "}
                <ArrowDown className="w-3 h-3" />
              </button>
            )}
          </div>
        </motion.div>

        {/* Horizontal 1px Brushed Gold Architectural Hairline Wipe */}
        <motion.div
          key={`rule-${activeStudio?.key}`}
          initial={{ scaleX: 0, opacity: 0.95 }}
          animate={{ scaleX: 1, opacity: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: direction > 0 ? "left" : "right" }}
          className="h-[1px] w-full mb-4 pointer-events-none bg-[#C9A45C]"
        />

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={activeStudio?.key}
            custom={direction}
            initial={{
              opacity: 0,
              y: direction * 34,
              scale: 0.99,
              clipPath: direction > 0 ? "inset(6% 0% 0% 0%)" : "inset(0% 0% 6% 0%)",
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              clipPath: "inset(0% 0% 0% 0%)",
            }}
            exit={{
              opacity: 0,
              y: direction * -22,
              scale: 0.992,
            }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeStudio?.key === "dashboard" && <DashboardModule {...sharedProps} />}
            {activeStudio?.key === "inventory" && <InventoryModule {...sharedProps} />}
            {activeStudio?.key === "bookings" && <BookingsModule {...sharedProps} />}
            {activeStudio?.key === "guests" && <GuestsModule {...sharedProps} />}
            {activeStudio?.key === "portal_monitor" && <PortalMonitorModule {...sharedProps} />}
            {activeStudio?.key === "checkin_checkout" && <CheckinCheckoutModule {...sharedProps} />}
            {activeStudio?.key === "qr_passes" && (
              <QrPassModule snapshot={snapshot} onSnapshotUpdate={sharedProps.onSnapshotUpdate} />
            )}
            {activeStudio?.key === "extensions" && <ExtensionsAndTransfersModule {...sharedProps} />}
            {activeStudio?.key === "payments" && <PaymentsModule {...sharedProps} />}
            {activeStudio?.key === "receipts" && <ReceiptsModule {...sharedProps} />}
            {activeStudio?.key === "invoices" && <InvoicesModule {...sharedProps} />}
            {activeStudio?.key === "accounts" && <AccountsModule {...sharedProps} />}
            {activeStudio?.key === "housekeeping" && <HousekeepingModule {...sharedProps} />}
            {activeStudio?.key === "maintenance" && <MaintenanceModule {...sharedProps} />}
            {activeStudio?.key === "notifications" && <NotificationsModule {...sharedProps} />}
            {activeStudio?.key === "reports" && <ReportsModule {...sharedProps} />}
            {activeStudio?.key === "staff" && (
              <StaffPermissionsModule {...sharedProps} currentSession={session} />
            )}
            {activeStudio?.key === "police_reports" && <PoliceRegistrationModule {...sharedProps} />}
          </motion.div>
        </AnimatePresence>

        {/* Bottom Scroll Cue */}
        <div className="mt-10 pt-5 border-t border-[#C9A45C]/25 flex flex-wrap items-center justify-between gap-3 text-xs text-[#FFFFFF]/75">
          <div>
            {prevStudio ? (
              <button
                type="button"
                onClick={() => navigateToStudio(prevStudio.key)}
                className="hover:text-[#C9A45C] inline-flex items-center gap-1.5"
              >
                <ArrowUp className="w-3.5 h-3.5 text-[#C9A45C]" /> Scroll Up: {prevStudio.code} ·{" "}
                {prevStudio.label}
              </button>
            ) : (
              <span>Start of {activeRole.replace("_", "/")} Sequence</span>
            )}
          </div>
          <div className="font-mono-code text-[11px] text-[#C9A45C]">
            {activeStudio?.code} / {String(permittedStudios.length).padStart(2, "0")}
          </div>
          <div>
            {nextStudio ? (
              <button
                type="button"
                onClick={() => navigateToStudio(nextStudio.key)}
                className="hover:underline font-medium text-[#C9A45C] inline-flex items-center gap-1.5"
              >
                Scroll Down: {nextStudio.code} · {nextStudio.label}{" "}
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            ) : (
              <Link href="/privacy-policy" className="hover:text-[#C9A45C]">
                Policies & Compliance →
              </Link>
            )}
          </div>
        </div>
      </main>

      <SiteFooter />

      <BedActionDrawer
        bedSnap={selectedBedSnap}
        snapshot={snapshot}
        onClose={() => setSelectedBedId(undefined)}
        onActionSuccess={(updated, msg) => {
          setSnapshot(updated);
          showToast(msg);
        }}
        onStartReallocate={(bookingId, fromBedCode) => {
          setReallocateCtx({ bookingId, fromBedCode });
          if (activeStudio?.key !== "dashboard" && activeStudio?.key !== "inventory") {
            navigateToStudio("inventory");
          }
          showToast(`Select an AVAILABLE green bed in 3D to transfer from ${fromBedCode}`);
        }}
        onViewGuest={(guestId) => {
          setHighlightedGuestId(guestId);
          navigateToStudio("guests");
        }}
      />

      <PrintableDocumentModal
        payload={previewPayload}
        hostel={snapshot.hostel}
        onClose={() => setPreviewPayload(null)}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 bg-[#06201F] text-[#FFFFFF] border border-[#C9A45C] text-xs font-medium shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#C9A45C] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
