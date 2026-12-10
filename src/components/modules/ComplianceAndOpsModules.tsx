"use client";

import React, { useMemo, useState } from "react";
import {
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Lock,
  Plus,
  Printer,
  Shield,
  ShieldAlert,
  Sparkles,
  Unlock,
  UserCog,
  Wrench,
} from "lucide-react";
import type { StaffSession } from "@/lib/auth";
import type {
  HostelSnapshot,
  HousekeepingTask,
  MaintenanceRecord,
  PoliceReport,
  StaffRole,
  StaffUser,
} from "@/types/hostel";
import type { PrintableDocPayload } from "@/components/PrintableDocumentModal";
import { addDays, formatInr, todayIso } from "@/lib/dates";
import {
  exportPoliceReportPdf,
  exportRowsToCsv,
  exportRowsToExcel,
  exportTableToPdf,
} from "@/lib/export-utils";

interface OpsComplianceProps {
  snapshot: HostelSnapshot;
  activeRole: StaffRole;
  onSnapshotUpdate: (snap: HostelSnapshot, toast: string) => void;
  onOpenPreview: (payload: PrintableDocPayload) => void;
  currentSession?: StaffSession;
}

export function HousekeepingModule({ snapshot, onSnapshotUpdate }: OpsComplianceProps) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const columns: Array<{ key: HousekeepingTask["status"]; title: string; color: string }> = [
    { key: "CLEANING_PENDING", title: "Cleaning Pending", color: "border-[#C9A45C]/45 text-[#C9A45C]" },
    { key: "CLEANING_IN_PROGRESS", title: "In Progress", color: "border-[#C9A45C]/75 text-[#E5C785]" },
    { key: "INSPECTION_PENDING", title: "Inspection Pending", color: "border-[#FFFFFF]/40 text-[#FFFFFF]" },
    { key: "CLEAN_READY", title: "Clean & Ready", color: "border-[#C9A45C] text-[#C9A45C]" },
  ];

  async function advanceTask(taskId: string, nextStatus: HousekeepingTask["status"], bedCode: string) {
    setBusyId(taskId);
    try {
      const res = await fetch("/api/beds/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "HOUSEKEEPING_ADVANCE", taskId, nextStatus }),
      });
      const data = await res.json();
      if (data.ok) {
        onSnapshotUpdate(data.snapshot, `Bed ${bedCode} housekeeping → ${nextStatus.replace(/_/g, " ")}`);
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="glass-panel p-4">
        <h2 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#C9A45C]" /> Wing 13 — 3D-Linked Housekeeping Kanban
        </h2>
        <p className="text-xs text-[#FFFFFF]/65">
          Every stage immediately updates the 3D Dormitory Map (Cyan sweeping particles → Violet magnifying glass → Emerald Ready).
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {columns.map((col) => {
          const items = snapshot.housekeepingTasks.filter((t) => t.status === col.key);
          return (
            <div key={col.key} className={`glass-panel p-3.5 border ${col.color} space-y-3`}>
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{col.title}</span>
                <span className="px-2 py-0.5 border border-[#C9A45C]/35 bg-[#061A19] text-[#FFFFFF]">{items.length}</span>
              </div>
              {items.length === 0 ? (
                <div className="text-[11px] text-[#FFFFFF]/50 py-4 text-center">No beds in this stage</div>
              ) : (
                items.map((t) => (
                  <div key={t.id} className="bg-[#061A19] border border-[#C9A45C]/25 p-3 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#FFFFFF]">Bed {t.bedCode}</span>
                      <span className="text-[10px] text-[#C9A45C]">{t.assignedTo}</span>
                    </div>
                    <div className="text-[11px] text-[#FFFFFF]/70">{t.notes}</div>
                    {col.key !== "CLEAN_READY" && (
                      <button
                        type="button"
                        disabled={busyId === t.id}
                        onClick={() => {
                          const next: HousekeepingTask["status"] =
                            col.key === "CLEANING_PENDING"
                              ? "CLEANING_IN_PROGRESS"
                              : col.key === "CLEANING_IN_PROGRESS"
                              ? "INSPECTION_PENDING"
                              : "CLEAN_READY";
                          advanceTask(t.id, next, t.bedCode);
                        }}
                        className="w-full py-1.5 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] border border-[#C9A45C]/45 text-[#C9A45C] font-semibold transition"
                      >
                        {col.key === "CLEANING_PENDING"
                          ? "Start Cleaning →"
                          : col.key === "CLEANING_IN_PROGRESS"
                          ? "Send to Inspection →"
                          : "Sign Off Clean & Ready ✓"}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function MaintenanceModule({ snapshot, onSnapshotUpdate }: OpsComplianceProps) {
  const [bedCode, setBedCode] = useState("C1-U3");
  const [category, setCategory] = useState<MaintenanceRecord["category"]>("Electrical");
  const [severity, setSeverity] = useState<MaintenanceRecord["severity"]>("HIGH");
  const [description, setDescription] = useState("");
  const [blocksBed, setBlocksBed] = useState(true);

  async function handleLogIssue(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/beds/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "BLOCK_MAINTENANCE",
        bedCode,
        category,
        severity,
        description: description || `${category} maintenance issue`,
        blocksBed,
      }),
    });
    const data = await res.json();
    if (data.ok) {
      setDescription("");
      onSnapshotUpdate(data.snapshot, `Logged maintenance ticket on ${bedCode}`);
    }
  }

  async function handleResolve(ticketId: string, code: string) {
    const res = await fetch("/api/beds/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "RESOLVE_MAINTENANCE", ticketId }),
    });
    const data = await res.json();
    if (data.ok) onSnapshotUpdate(data.snapshot, `Resolved ticket ${code} & released bed`);
  }

  return (
    <div className="space-y-4">
      <div className="glass-panel p-4">
        <h2 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
          <Wrench className="w-4 h-4 text-[#C9A45C]" /> Wing 14 — Maintenance &amp; 3D Bed Blocking
        </h2>
        <p className="text-xs text-[#FFFFFF]/65">
          Logging a blocking issue immediately paints the bunk Crimson Red with caution barrier tape in the 3D floorplan.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <form onSubmit={handleLogIssue} className="glass-panel p-4 space-y-3 text-xs">
          <div className="font-bold text-sm text-[#FFFFFF]">Log Maintenance Issue</div>
          <select
            value={bedCode}
            onChange={(e) => setBedCode(e.target.value)}
            className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
          >
            {snapshot.beds.map((b) => (
              <option key={b.bed.id} value={b.bed.bedCode}>
                {b.bed.bedCode}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MaintenanceRecord["category"])}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            >
              {["Bed damage", "Mattress", "Electrical", "AC/Fan", "Plumbing", "Locks"].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as MaintenanceRecord["severity"])}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            >
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
          </div>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe repair details..."
            className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF] placeholder:text-[#FFFFFF]/40"
          />
          <label className="flex items-center gap-2 text-[#FFFFFF]/80">
            <input type="checkbox" checked={blocksBed} onChange={(e) => setBlocksBed(e.target.checked)} className="accent-[#C9A45C]" />
            Immediately block bed in 3D &amp; prevent bookings
          </label>
          <button type="submit" className="w-full py-2 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold transition">
            Log Ticket &amp; Block Bed
          </button>
        </form>

        <div className="lg:col-span-2 glass-panel p-4 space-y-3">
          <div className="text-sm font-bold text-[#FFFFFF]">Active &amp; Resolved Maintenance Tickets</div>
          {snapshot.maintenanceRecords.map((m) => (
            <div
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-3 bg-[#061A19] border border-[#C9A45C]/25 p-3 text-xs"
            >
              <div>
                <div className="font-bold text-[#FFFFFF]">
                  {m.ticketCode} • Bed {m.bedCode} — {m.category} ({m.severity})
                </div>
                <div className="text-[#FFFFFF]/75">{m.description}</div>
                <div className="text-[10px] text-[#FFFFFF]/55 mt-0.5">
                  Reported by {m.reportedBy} • Status: {m.status}
                </div>
              </div>
              {m.status !== "RESOLVED" ? (
                <button
                  type="button"
                  onClick={() => handleResolve(m.id, m.ticketCode)}
                  className="px-3 py-1.5 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold transition"
                >
                  Mark Resolved &amp; Release
                </button>
              ) : (
                <span className="px-2.5 py-1 border border-[#C9A45C]/40 bg-[#0A2B29] text-[#C9A45C] font-semibold">
                  Resolved
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function NotificationsModule({ snapshot }: OpsComplianceProps) {
  return (
    <div className="space-y-4">
      <div className="glass-panel p-4">
        <h2 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#C9A45C]" /> Dispatch 15 — Notifications Center (WhatsApp, SMS/OTP, Email, In-App)
        </h2>
        <p className="text-xs text-[#FFFFFF]/65">
          Automated event-driven dispatch logs for booking confirmations, self-check-in links, extension approvals, GST invoices, and weekly police alerts.
        </p>
      </div>

      <div className="space-y-2.5">
        {snapshot.notifications.map((n) => (
          <div key={n.id} className="glass-panel p-4 flex flex-wrap items-start justify-between gap-3 text-xs">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 border border-[#C9A45C]/40 bg-[#C9A45C]/15 text-[#C9A45C] font-bold text-[10px]">
                  {n.channel}
                </span>
                <span className="font-bold text-[#FFFFFF]">{n.subject}</span>
                {n.bookingCode && <span className="font-mono text-[#FFFFFF]/55">({n.bookingCode})</span>}
              </div>
              <div className="text-[#FFFFFF]/80">{n.messageBody}</div>
              <div className="text-[10px] text-[#FFFFFF]/55">
                To: {n.recipient} • Template: {n.templateKey} • {new Date(n.createdAt).toLocaleString("en-IN")}
              </div>
            </div>
            <span className="px-2 py-0.5 border border-[#C9A45C]/30 bg-[#061A19] text-[#C9A45C] font-semibold">
              {n.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const OPERATIONAL_REPORTS = [
  "1. Daily Bed Occupancy & Availability",
  "2. Cabin-Wise Utilization Report",
  "3. Booking Source Performance (MMT/Goibibo/Direct)",
  "4. Daily Arrivals & Departures Manifest",
  "5. In-House Guest Census (Gender Ratio)",
  "6. Self-Check-In Portal Conversion Report",
  "7. Stay Extension & Rejection Audit",
  "8. Bed Transfer & Reallocation History",
  "9. Housekeeping Turnaround & SLA Report",
  "10. Maintenance Downtime & Blocker Log",
  "11. No-Show & Cancellation Analysis",
  "12. Repeat Guest Loyalty & LTV Report",
];

const FINANCIAL_REPORTS = [
  "1. Daily Collection Summary (Cash/UPI/Bank/PG)",
  "2. Property Direct vs OTA Settlement Split",
  "3. Outstanding Guest Balances & Aging",
  "4. Advance Receipts Register (ADV-YYYY)",
  "5. Payment Receipts Register (PAY-YYYY)",
  "6. GST Tax Invoice Register (HSN/SAC 996311)",
  "7. Credit Notes & Refund Vouchers Ledger",
  "8. Shift Cash Reconciliation & Discrepancy",
  "9. Property Operating Expenses Breakdown",
  "10. Monthly Gross vs Net RevPAB Report",
];

export function ReportsModule({ snapshot }: OpsComplianceProps) {
  const today = todayIso();
  const [startDate, setStartDate] = useState(addDays(today, -7));
  const [endDate, setEndDate] = useState(today);
  const [selectedReport, setSelectedReport] = useState(OPERATIONAL_REPORTS[0]);

  const reportTable = useMemo(() => {
    const isFinancial = FINANCIAL_REPORTS.includes(selectedReport);
    if (!isFinancial) {
      const headers = ["Bed", "Cabin", "Status", "Guest", "Booking ID", "Check-In", "Check-Out", "Tariff"];
      const rows = snapshot.beds.map((b) => [
        b.bed.bedCode,
        b.bed.cabinCode,
        b.visualStatus,
        b.guest?.fullName || "—",
        b.booking?.bookingCode || "—",
        b.booking?.checkInDate || "—",
        b.booking?.checkOutDate || "—",
        formatInr(b.bed.baseTariff),
      ]);
      return { headers, rows };
    }
    const headers = ["Booking ID", "Source", "Guest", "Total", "Tax (GST)", "Paid", "Balance Due", "Collection Mode"];
    const rows = snapshot.bookings.map((b) => [
      b.bookingCode,
      b.source,
      b.primaryGuestName,
      formatInr(b.totalAmount),
      formatInr(b.taxAmount),
      formatInr(b.paidAmount),
      formatInr(b.balanceAmount),
      b.otaCollectionMode,
    ]);
    return { headers, rows };
  }, [selectedReport, snapshot]);

  return (
    <div className="space-y-4">
      <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#C9A45C]" /> Folio 16 — 12 Operational &amp; 10 Financial Reports
          </h2>
          <p className="text-xs text-[#FFFFFF]/65">
            Filter by date range and export any report directly to PDF, Excel (.xlsx), CSV, or Print.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="bg-[#061A19] border border-[#C9A45C]/30 px-2.5 py-1.5 text-[#FFFFFF]"
          />
          <span className="text-[#C9A45C]">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="bg-[#061A19] border border-[#C9A45C]/30 px-2.5 py-1.5 text-[#FFFFFF]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="glass-panel p-4 space-y-3 text-xs max-h-[520px] overflow-y-auto">
          <div className="font-bold text-[#C9A45C] uppercase tracking-wider text-[11px]">
            12 Operational Reports
          </div>
          <div className="space-y-1">
            {OPERATIONAL_REPORTS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setSelectedReport(r)}
                className={`w-full text-left px-3 py-1.5 transition ${
                  selectedReport === r
                    ? "bg-[#C9A45C] text-[#06201F] font-bold"
                    : "text-[#FFFFFF]/80 hover:bg-[#0A2B29]"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <div className="font-bold text-[#FFFFFF] uppercase tracking-wider text-[11px] pt-2">
            10 Financial Reports
          </div>
          <div className="space-y-1">
            {FINANCIAL_REPORTS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setSelectedReport(r)}
                className={`w-full text-left px-3 py-1.5 transition ${
                  selectedReport === r
                    ? "bg-[#C9A45C] text-[#06201F] font-bold"
                    : "text-[#FFFFFF]/80 hover:bg-[#0A2B29]"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 glass-panel p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C9A45C]/20 pb-3">
            <div>
              <div className="text-sm font-bold text-[#FFFFFF]">{selectedReport}</div>
              <div className="text-[11px] text-[#FFFFFF]/60">
                Range: {startDate} to {endDate} • {snapshot.hostel.name}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              <button
                type="button"
                onClick={() =>
                  exportTableToPdf(
                    "hostel-report",
                    selectedReport,
                    `${snapshot.hostel.name} | ${startDate} to ${endDate}`,
                    reportTable.headers,
                    reportTable.rows
                  )
                }
                className="px-2.5 py-1.5 bg-[#061A19] text-[#FFFFFF] hover:bg-[#C9A45C] hover:text-[#06201F] border border-[#C9A45C]/40 font-semibold flex items-center gap-1 transition"
              >
                <FileText className="w-3.5 h-3.5" /> PDF
              </button>
              <button
                type="button"
                onClick={() =>
                  exportRowsToExcel("hostel-report", "Report", reportTable.headers, reportTable.rows)
                }
                className="px-2.5 py-1.5 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-semibold flex items-center gap-1 transition"
              >
                <Download className="w-3.5 h-3.5" /> Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={() =>
                  exportRowsToCsv("hostel-report", reportTable.headers, reportTable.rows)
                }
                className="px-2.5 py-1.5 bg-[#061A19] text-[#C9A45C] hover:bg-[#0A2B29] border border-[#C9A45C]/40 font-semibold flex items-center gap-1 transition"
              >
                CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-2.5 py-1.5 border border-[#C9A45C]/30 bg-[#0A2B29] text-[#FFFFFF] hover:border-[#FFFFFF] font-semibold flex items-center gap-1 transition"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#061A19] text-[#C9A45C] text-[10px] uppercase border-b border-[#C9A45C]/25">
                <tr>
                  {reportTable.headers.map((h) => (
                    <th key={h} className="p-2.5">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C9A45C]/15">
                {reportTable.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#0A2B29]/70 transition">
                    {row.map((cell, ci) => (
                      <td key={ci} className="p-2.5 text-[#FFFFFF]/85">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StaffPermissionsModule({
  snapshot,
  onSnapshotUpdate,
  currentSession,
}: OpsComplianceProps) {
  const [selectedRole, setSelectedRole] = useState<StaffRole>("RECEPTION");

  // Admin-Only Password & Credentials Verification Gate
  const [adminEmail, setAdminEmail] = useState(currentSession?.email || "");
  const [adminPasscode, setAdminPasscode] = useState("");
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [vaultBusy, setVaultBusy] = useState(false);

  // User Editing State
  const [editingUser, setEditingUser] = useState<StaffUser | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editRole, setEditRole] = useState<StaffRole>("RECEPTION");
  const [editActive, setEditActive] = useState(true);
  const [editNewPasscode, setEditNewPasscode] = useState("");

  // New User Creation State
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newRole, setNewRole] = useState<StaffRole>("RECEPTION");
  const [newPasscode, setNewPasscode] = useState("");

  async function togglePerm(
    roleName: StaffRole,
    moduleKey: string,
    field: "canView" | "canCreate" | "canEdit" | "canApprove" | "canDecryptId"
  ) {
    const res = await fetch("/api/staff/permissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roleName, moduleKey, field }),
    });
    const data = await res.json();
    if (data.ok) {
      onSnapshotUpdate(data.snapshot, `Updated ${roleName} access permission (${moduleKey})`);
    }
  }

  async function handleUnlockAdminVault(e: React.FormEvent) {
    e.preventDefault();
    setVaultBusy(true);
    setVaultError(null);
    try {
      const res = await fetch("/api/staff/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "VERIFY_ADMIN",
          adminEmail: adminEmail.trim(),
          adminPasscode: adminPasscode.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Admin verification failed");
      setAdminUnlocked(true);
      onSnapshotUpdate(snapshot, `Admin Credential Vault unlocked by ${data.adminName}`);
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : "Verification denied");
    } finally {
      setVaultBusy(false);
    }
  }

  function startEditUser(u: StaffUser) {
    setEditingUser(u);
    setEditName(u.fullName);
    setEditEmail(u.email);
    setEditPhone(u.phone);
    setEditRole(u.roleName);
    setEditActive(u.isActive);
    setEditNewPasscode("");
    setVaultError(null);
  }

  async function handleSaveUserEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setVaultBusy(true);
    setVaultError(null);
    try {
      const res = await fetch("/api/staff/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_USER",
          adminEmail: adminEmail.trim(),
          adminPasscode: adminPasscode.trim(),
          userId: editingUser.id,
          fullName: editName,
          email: editEmail,
          phone: editPhone,
          roleName: editRole,
          isActive: editActive,
          newPasscode: editNewPasscode.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Failed to update user");
      if (editingUser.email.toLowerCase() === adminEmail.trim().toLowerCase()) {
        setAdminEmail(data.user.email);
        if (editNewPasscode.trim()) {
          setAdminPasscode(editNewPasscode.trim());
        }
      }
      setEditingUser(null);
      setEditNewPasscode("");
      onSnapshotUpdate(data.snapshot, `Updated staff account ${data.user.staffCode}`);
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setVaultBusy(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setVaultBusy(true);
    setVaultError(null);
    try {
      const res = await fetch("/api/staff/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE_USER",
          adminEmail: adminEmail.trim(),
          adminPasscode: adminPasscode.trim(),
          fullName: newName,
          email: newEmail,
          phone: newPhone,
          roleName: newRole,
          passcode: newPasscode,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Failed to create user");
      setNewName("");
      setNewEmail("");
      setNewPhone("");
      setNewPasscode("");
      onSnapshotUpdate(data.snapshot, `Created staff user ${data.user.staffCode} (${data.user.email})`);
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : "Creation failed");
    } finally {
      setVaultBusy(false);
    }
  }

  const rolePerms = snapshot.permissions.filter((p) => p.roleName === selectedRole);

  return (
    <div className="space-y-6">
      {/* ADMIN-ONLY PASSWORD-LOCKED CREDENTIALS & USER EDITOR SECTION */}
      <div className="border border-[#C9A45C]/40 bg-[#0A2B29] text-[#FFFFFF] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C9A45C]/25 pb-4">
          <div>
            <div className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-[#C9A45C]">
              Admin-Only Restricted Vault
            </div>
            <h2 className="text-xl font-medium tracking-tight text-[#FFFFFF] flex items-center gap-2 mt-0.5">
              <UserCog className="w-5 h-5 text-[#C9A45C]" /> Admin Credentials &amp; Editable Staff User Management
            </h2>
            <p className="text-xs text-[#FFFFFF]/70">
              Accessible exclusively after re-verifying Owner/Admin login credentials and shift password.
              Edit staff names, emails, roles, active status, and passcodes.
            </p>
          </div>
          {adminUnlocked ? (
            <button
              type="button"
              onClick={() => {
                setAdminUnlocked(false);
                setAdminPasscode("");
                setEditingUser(null);
              }}
              className="px-3.5 py-2 border border-[#C9A45C]/45 bg-[#06201F] hover:bg-[#C9A45C] hover:text-[#06201F] text-[#FFFFFF] text-xs font-medium inline-flex items-center gap-1.5 transition"
            >
              <Lock className="w-3.5 h-3.5" /> Lock Vault
            </button>
          ) : (
            <span className="px-3 py-1 border border-[#C9A45C]/35 bg-[#06201F] text-[#C9A45C] text-[11px] font-mono-code inline-flex items-center gap-1.5">
              <Lock className="w-3 h-3" /> LOCKED
            </span>
          )}
        </div>

        {vaultError && (
          <div className="border border-[#C9A45C] bg-[#061A19] p-3 text-xs text-[#FFFFFF]">
            {vaultError}
          </div>
        )}

        {!adminUnlocked ? (
          <form
            onSubmit={handleUnlockAdminVault}
            className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end bg-[#06201F] border border-[#C9A45C]/25 p-4"
          >
            <div className="md:col-span-5 space-y-1 text-xs">
              <label className="text-[#C9A45C] block">Admin Login Email</label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="Admin email"
                className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2.5 text-[#FFFFFF] text-xs focus:outline-none focus:border-[#C9A45C]"
              />
            </div>
            <div className="md:col-span-4 space-y-1 text-xs">
              <label className="text-[#C9A45C] block">Admin Password / Passcode</label>
              <input
                type="password"
                required
                value={adminPasscode}
                onChange={(e) => setAdminPasscode(e.target.value)}
                placeholder="Enter Admin passcode"
                className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2.5 text-[#FFFFFF] font-mono-code text-xs focus:outline-none focus:border-[#C9A45C]"
              />
            </div>
            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={vaultBusy}
                className="w-full py-2.5 px-4 bg-[#C9A45C] text-[#06201F] hover:bg-[#DFC07C] font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition"
              >
                <Unlock className="w-3.5 h-3.5" />
                {vaultBusy ? "Verifying..." : "Verify & Unlock Editor"}
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Editable Staff Users List */}
            <div className="xl:col-span-7 space-y-2.5">
              <div className="text-xs font-medium uppercase tracking-[0.16em] text-[#C9A45C]">
                Staff Accounts (Click Edit to Modify Credentials or Role)
              </div>
              <div className="divide-y divide-[#C9A45C]/20 border border-[#C9A45C]/25 bg-[#06201F]">
                {snapshot.staffUsers.map((u) => (
                  <div
                    key={u.id}
                    className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#FFFFFF] flex items-center gap-2">
                        <span>{u.fullName}</span>
                        <span className="font-mono-code text-[10px] text-[#C9A45C]">
                          ({u.staffCode})
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] border ${
                            u.isActive
                              ? "border-[#C9A45C]/50 bg-[#0A2B29] text-[#C9A45C]"
                              : "border-[#FFFFFF]/25 bg-[#061A19] text-[#FFFFFF]/55"
                          }`}
                        >
                          {u.isActive ? "ACTIVE" : "DISABLED"}
                        </span>
                      </div>
                      <div className="text-[#FFFFFF]/65 mt-0.5">
                        {u.roleName} · {u.email} · {u.phone}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => startEditUser(u)}
                      className="px-3 py-1.5 border border-[#C9A45C]/40 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] text-[#FFFFFF] text-xs font-medium transition"
                    >
                      Edit User
                    </button>
                  </div>
                ))}
              </div>

              {/* Inline Edit User Drawer/Form */}
              {editingUser && (
                <form
                  onSubmit={handleSaveUserEdit}
                  className="border border-[#C9A45C]/50 bg-[#06201F] p-4 space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between border-b border-[#C9A45C]/25 pb-2">
                    <span className="font-semibold text-[#C9A45C] flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" /> Editing {editingUser.staffCode} —{" "}
                      {editingUser.fullName}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingUser(null)}
                      className="text-[#C9A45C] hover:text-[#FFFFFF]"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Full Name"
                      className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                    />
                    <input
                      required
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      placeholder="Email"
                      className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                    />
                    <input
                      required
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="Phone"
                      className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                    />
                    <select
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value as StaffRole)}
                      className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                    >
                      <option value="OWNER_ADMIN">OWNER_ADMIN</option>
                      <option value="RECEPTION">RECEPTION</option>
                      <option value="HOUSEKEEPING">HOUSEKEEPING</option>
                    </select>
                    <input
                      type="password"
                      value={editNewPasscode}
                      onChange={(e) => setEditNewPasscode(e.target.value)}
                      placeholder="New Passcode (leave blank to keep)"
                      className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF] font-mono-code"
                    />
                    <label className="flex items-center gap-2 px-2 text-[#FFFFFF]">
                      <input
                        type="checkbox"
                        checked={editActive}
                        onChange={(e) => setEditActive(e.target.checked)}
                        className="accent-[#C9A45C] w-4 h-4"
                      />
                      Account Active
                    </label>
                  </div>
                  <button
                    type="submit"
                    disabled={vaultBusy}
                    className="px-4 py-2 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-semibold transition"
                  >
                    {vaultBusy ? "Saving..." : "Save Staff Changes"}
                  </button>
                </form>
              )}
            </div>

            {/* Create New Staff User */}
            <form
              onSubmit={handleCreateUser}
              className="xl:col-span-5 border border-[#C9A45C]/30 bg-[#06201F] p-4 space-y-3 text-xs h-fit"
            >
              <div className="font-semibold text-[#FFFFFF] flex items-center gap-1.5 border-b border-[#C9A45C]/25 pb-2">
                <Plus className="w-4 h-4 text-[#C9A45C]" /> Create New Staff Account
              </div>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Full Name"
                className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
              />
              <input
                required
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Staff Email"
                className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="Phone"
                  className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                />
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as StaffRole)}
                  className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
                >
                  <option value="RECEPTION">RECEPTION</option>
                  <option value="HOUSEKEEPING">HOUSEKEEPING</option>
                  <option value="OWNER_ADMIN">OWNER_ADMIN</option>
                </select>
              </div>
              <input
                required
                type="password"
                value={newPasscode}
                onChange={(e) => setNewPasscode(e.target.value)}
                placeholder="Initial Passcode (min 4 chars)"
                className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF] font-mono-code"
              />
              <button
                type="submit"
                disabled={vaultBusy}
                className="w-full py-2.5 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-semibold transition"
              >
                {vaultBusy ? "Creating..." : "Create Staff Credentials"}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* RBAC Matrix */}
      <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-medium text-[#FFFFFF] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#C9A45C]" /> Atelier 17 — Role Permissions Matrix &amp; Immutable Audit Logs
          </h2>
          <p className="text-xs text-[#FFFFFF]/65">
            Configure studio permissions across Owner/Admin, Reception, and Housekeeping roles.
          </p>
        </div>
        <div className="flex gap-1 bg-[#061A19] p-1 border border-[#C9A45C]/30">
          {(["OWNER_ADMIN", "RECEPTION", "HOUSEKEEPING"] as StaffRole[]).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setSelectedRole(role)}
              className={`px-3 py-1.5 text-xs font-medium transition ${
                selectedRole === role ? "bg-[#C9A45C] text-[#06201F]" : "text-[#FFFFFF]/70 hover:text-[#FFFFFF]"
              }`}
            >
              {role.replace("_", "/")}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 glass-panel overflow-hidden">
          <div className="overflow-x-auto max-h-[460px]">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#061A19] text-[#C9A45C] text-[10px] uppercase sticky top-0 border-b border-[#C9A45C]/25">
                <tr>
                  <th className="p-3">Workspace Studio</th>
                  <th className="p-3 text-center">View</th>
                  <th className="p-3 text-center">Create</th>
                  <th className="p-3 text-center">Edit</th>
                  <th className="p-3 text-center">Approve</th>
                  <th className="p-3 text-center">Decrypt ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C9A45C]/15">
                {rolePerms.map((p) => (
                  <tr key={p.moduleKey} className="hover:bg-[#0A2B29]/70 transition">
                    <td className="p-2.5 font-medium text-[#FFFFFF]">{p.moduleLabel}</td>
                    {(["canView", "canCreate", "canEdit", "canApprove", "canDecryptId"] as const).map(
                      (field) => (
                        <td key={field} className="p-2.5 text-center">
                          <input
                            type="checkbox"
                            checked={p[field]}
                            onChange={() => togglePerm(selectedRole, p.moduleKey, field)}
                            className="accent-[#C9A45C] w-4 h-4 cursor-pointer"
                          />
                        </td>
                      )
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-panel p-4 space-y-3">
          <div className="text-xs font-medium uppercase tracking-[0.16em] text-[#C9A45C]">
            Recent Immutable Audit Logs
          </div>
          <div className="space-y-1.5 max-h-[400px] overflow-y-auto text-[11px]">
            {snapshot.auditLogs.slice(0, 14).map((log) => (
              <div key={log.id} className="bg-[#061A19] border border-[#C9A45C]/20 p-2.5 text-[#FFFFFF]/80">
                <span className="font-semibold text-[#FFFFFF]">{log.action}</span> · {log.entityId} by{" "}
                <span className="text-[#C9A45C]">{log.actorName}</span> ({log.actorRole})
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PoliceRegistrationModule({
  snapshot,
  onSnapshotUpdate,
  onOpenPreview,
}: OpsComplianceProps) {
  const today = todayIso();
  const [rangeType, setRangeType] = useState<PoliceReport["rangeType"]>("WEEKLY");
  const [startDate, setStartDate] = useState(addDays(today, -6));
  const [endDate, setEndDate] = useState(today);
  const [busy, setBusy] = useState(false);

  function applyPreset(preset: PoliceReport["rangeType"]) {
    setRangeType(preset);
    if (preset === "DAILY") {
      setStartDate(today);
      setEndDate(today);
    } else if (preset === "WEEKLY") {
      setStartDate(addDays(today, -6));
      setEndDate(today);
    } else if (preset === "15_DAY") {
      setStartDate(addDays(today, -14));
      setEndDate(today);
    } else if (preset === "MONTHLY") {
      setStartDate(addDays(today, -29));
      setEndDate(today);
    }
  }

  // Live preview of date-overlap query directly from check-in/out records
  const liveOverlapEntries = useMemo(() => {
    const endPlusOne = `${addDays(endDate, 1)}T00:00:00.000Z`;
    const startBoundary = `${startDate}T00:00:00.000Z`;
    return snapshot.checkins
      .filter(
        (chk) =>
          chk.actualCheckin < endPlusOne &&
          (chk.actualCheckout === null || chk.actualCheckout > startBoundary)
      )
      .map((chk, idx) => {
        const guest = snapshot.guests.find((g) => g.id === chk.guestId)!;
        return {
          serialNumber: idx + 1,
          guest,
          chk,
        };
      });
  }, [snapshot.checkins, snapshot.guests, startDate, endDate]);

  async function handleGenerateReport(parentReportId?: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/police-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rangeType, startDate, endDate, parentReportId }),
      });
      const data = await res.json();
      if (data.ok) {
        onSnapshotUpdate(
          data.snapshot,
          `Generated Police Register ${data.report.reportCode} (v${data.report.versionNumber})`
        );
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateStatus(reportId: string, status: PoliceReport["status"]) {
    const res = await fetch("/api/police-reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_STATUS", reportId, status }),
    });
    const data = await res.json();
    if (data.ok) onSnapshotUpdate(data.snapshot, `Police report marked ${status}`);
  }

  const activeReport = snapshot.policeReports[0];

  return (
    <div className="space-y-4">
      <div className="glass-panel p-4 border border-[#C9A45C]/45">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-[#C9A45C]" /> Register 18 — Police Guest Registration &amp; Compliance
            </h2>
            <p className="text-xs text-[#FFFFFF]/65">
              Date-Overlap Query:{" "}
              <code className="text-[#C9A45C]">
                actual_checkin &lt; (End_Date + 1d) AND (actual_checkout &gt; Start_Date OR actual_checkout IS NULL)
              </code>{" "}
              • Preserves all version history (Draft → Generated → Submitted → Corrected).
            </p>
          </div>
          <div className="text-xs text-right">
            <div className="text-[#C9A45C]">Jurisdiction</div>
            <div className="font-bold text-[#FFFFFF]">{snapshot.hostel.policeStationName}</div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["DAILY", "WEEKLY", "15_DAY", "MONTHLY", "CUSTOM"] as PoliceReport["rangeType"][]).map(
            (r) => (
              <button
                key={r}
                type="button"
                onClick={() => applyPreset(r)}
                className={`px-3 py-1.5 font-semibold border transition ${
                  rangeType === r
                    ? "bg-[#C9A45C] text-[#06201F] border-[#C9A45C] font-bold"
                    : "bg-[#061A19] border-[#C9A45C]/25 text-[#FFFFFF]/80 hover:border-[#C9A45C]"
                }`}
              >
                {r.replace("_", "-")}
              </button>
            )
          )}
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setRangeType("CUSTOM");
              setStartDate(e.target.value);
            }}
            className="bg-[#061A19] border border-[#C9A45C]/30 px-2.5 py-1.5 text-[#FFFFFF]"
          />
          <span className="text-[#C9A45C]">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setRangeType("CUSTOM");
              setEndDate(e.target.value);
            }}
            className="bg-[#061A19] border border-[#C9A45C]/30 px-2.5 py-1.5 text-[#FFFFFF]"
          />
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => handleGenerateReport()}
          className="px-4 py-2 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold flex items-center gap-1.5 transition"
        >
          <ClipboardCheck className="w-4 h-4" />
          Generate Versioned Police Register ({liveOverlapEntries.length} Guests)
        </button>
      </div>

      {/* Live Overlap Preview Table */}
      <div className="glass-panel p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-bold text-[#FFFFFF]">
            Live Date-Overlap Register Preview ({liveOverlapEntries.length} Overlapping Stays)
          </div>
          {activeReport && (
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() => onOpenPreview({ kind: "POLICE_REPORT", doc: activeReport })}
                className="px-3 py-1.5 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] border border-[#C9A45C]/45 text-[#C9A45C] font-semibold flex items-center gap-1 transition"
              >
                <FileText className="w-3.5 h-3.5" /> Printable Register Preview
              </button>
              <button
                type="button"
                onClick={() => exportPoliceReportPdf(activeReport, snapshot.hostel)}
                className="px-3 py-1.5 bg-[#061A19] border border-[#C9A45C]/35 text-[#FFFFFF] hover:border-[#FFFFFF] font-semibold transition"
              >
                PDF
              </button>
              <button
                type="button"
                onClick={() =>
                  exportRowsToExcel(
                    activeReport.reportCode,
                    "Police Register",
                    ["S.No", "Name", "ID", "Address", "State", "District", "PIN", "Mobile", "Bed", "Check-in", "Check-out"],
                    activeReport.entries.map((e) => [
                      e.serialNumber,
                      e.guestFullName,
                      `${e.idType} ${e.idNumberMasked}`,
                      e.fullAddress,
                      e.state,
                      e.district,
                      e.pinCode,
                      e.mobile,
                      e.cabinBedLabel,
                      e.actualCheckin,
                      e.actualCheckout || "IN-HOUSE",
                    ])
                  )
                }
                className="px-3 py-1.5 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-semibold transition"
              >
                Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={() =>
                  exportRowsToCsv(
                    activeReport.reportCode,
                    ["S.No", "Name", "ID", "Address", "State", "District", "PIN", "Mobile", "Bed", "Check-in", "Check-out"],
                    activeReport.entries.map((e) => [
                      e.serialNumber,
                      e.guestFullName,
                      `${e.idType} ${e.idNumberMasked}`,
                      e.fullAddress,
                      e.state,
                      e.district,
                      e.pinCode,
                      e.mobile,
                      e.cabinBedLabel,
                      e.actualCheckin,
                      e.actualCheckout || "IN-HOUSE",
                    ])
                  )
                }
                className="px-3 py-1.5 bg-[#061A19] border border-[#C9A45C]/35 text-[#C9A45C] hover:bg-[#0A2B29] font-semibold transition"
              >
                CSV
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#061A19] text-[#C9A45C] text-[10px] uppercase border-b border-[#C9A45C]/25">
              <tr>
                <th className="p-2.5">S.No</th>
                <th className="p-2.5">Full Name (Per ID)</th>
                <th className="p-2.5">ID Type / Masked No.</th>
                <th className="p-2.5">Address / State / PIN</th>
                <th className="p-2.5">Mobile</th>
                <th className="p-2.5">Cabin / Bed</th>
                <th className="p-2.5">Actual Check-in</th>
                <th className="p-2.5">Actual Check-out</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C9A45C]/15">
              {liveOverlapEntries.map(({ serialNumber, guest, chk }) => (
                <tr key={chk.id} className="hover:bg-[#0A2B29]/70 transition">
                  <td className="p-2.5 font-mono text-[#FFFFFF]">{serialNumber}</td>
                  <td className="p-2.5 font-semibold text-[#FFFFFF]">{guest.fullName}</td>
                  <td className="p-2.5 font-mono text-[#FFFFFF]/80">
                    {guest.idType}: {guest.idNumberMasked}
                  </td>
                  <td className="p-2.5 text-[#FFFFFF]/80">
                    {guest.addressLine}, {guest.city}, {guest.district}, {guest.state} - {guest.pinCode}
                  </td>
                  <td className="p-2.5 font-mono text-[#FFFFFF]/80">{guest.mobile}</td>
                  <td className="p-2.5 font-semibold text-[#C9A45C]">
                    {chk.cabinCode} / {chk.bedCode}
                  </td>
                  <td className="p-2.5 text-[#FFFFFF]/80">
                    {new Date(chk.actualCheckin).toLocaleString("en-IN")}
                  </td>
                  <td className="p-2.5">
                    {chk.actualCheckout ? (
                      <span className="text-[#FFFFFF]/80">
                        {new Date(chk.actualCheckout).toLocaleString("en-IN")}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 border border-[#C9A45C] bg-[#C9A45C]/15 text-[#C9A45C] font-semibold">
                        IN-HOUSE
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Report Version History (Non-destructive) */}
      <div className="glass-panel p-4 space-y-2.5">
        <div className="text-sm font-bold text-[#FFFFFF]">
          Versioned Police Reports History (Prior versions are never deleted)
        </div>
        {snapshot.policeReports.map((rep) => (
          <div
            key={rep.id}
            className="flex flex-wrap items-center justify-between gap-3 bg-[#061A19] border border-[#C9A45C]/25 p-3 text-xs"
          >
            <div>
              <div className="font-bold text-[#FFFFFF]">
                {rep.reportCode} • v{rep.versionNumber} ({rep.rangeType}: {rep.startDate} → {rep.endDate})
              </div>
              <div className="text-[#FFFFFF]/65">
                {rep.totalGuests} Guests • Status:{" "}
                <span className="text-[#C9A45C] font-semibold">{rep.status}</span> • Generated by{" "}
                {rep.generatedBy}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenPreview({ kind: "POLICE_REPORT", doc: rep })}
                className="px-3 py-1.5 border border-[#C9A45C]/35 bg-[#0A2B29] hover:border-[#FFFFFF] text-[#FFFFFF] font-semibold transition"
              >
                Preview
              </button>
              {rep.status !== "SUBMITTED" && (
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(rep.id, "SUBMITTED")}
                  className="px-3 py-1.5 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold flex items-center gap-1 transition"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Mark Submitted
                </button>
              )}
              <button
                type="button"
                onClick={() => handleGenerateReport(rep.id)}
                className="px-3 py-1.5 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] border border-[#C9A45C]/45 text-[#C9A45C] font-semibold transition"
              >
                Issue Corrected v{rep.versionNumber + 1}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
