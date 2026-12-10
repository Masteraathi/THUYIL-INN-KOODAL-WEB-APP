"use client";

import React, { useState } from "react";
import {
  Ban,
  Calculator,
  CreditCard,
  FileCheck,
  FileText,
  Lock,
  Plus,
  Receipt,
  RefreshCcw,
  Share2,
} from "lucide-react";
import type { HostelSnapshot, PaymentMode, PaymentTransaction } from "@/types/hostel";
import type { PrintableDocPayload } from "@/components/PrintableDocumentModal";
import { formatInr } from "@/lib/dates";

interface FinanceProps {
  snapshot: HostelSnapshot;
  onSnapshotUpdate: (snap: HostelSnapshot, toast: string) => void;
  onOpenPreview: (payload: PrintableDocPayload) => void;
}

export function PaymentsModule({ snapshot, onSnapshotUpdate }: FinanceProps) {
  const [bookingId, setBookingId] = useState(
    snapshot.bookings.find((b) => b.balanceAmount > 0)?.id || snapshot.bookings[0]?.id || ""
  );
  const [amount, setAmount] = useState("1000");
  const [paymentType, setPaymentType] = useState<PaymentTransaction["paymentType"]>("BALANCE");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("UPI");
  const [refNo, setRefNo] = useState("");
  const [busy, setBusy] = useState(false);

  const propertyCollections = snapshot.payments
    .filter((p) => p.collectionBucket === "PROPERTY_COLLECTION" && p.status === "CAPTURED")
    .reduce((sum, p) => sum + p.amount, 0);
  const otaSettlements = snapshot.payments
    .filter((p) => p.collectionBucket === "OTA_SETTLEMENT" && p.status === "CAPTURED")
    .reduce((sum, p) => sum + p.amount, 0);

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "RECORD_PAYMENT",
          bookingId,
          amount: Number(amount),
          paymentType,
          paymentMode,
          referenceNumber: refNo || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error);
      onSnapshotUpdate(
        data.snapshot,
        `Recorded ${paymentMode} payment & issued receipt ${data.result.receipt.receiptNumber}`
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to record payment");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-panel p-4">
          <div className="text-xs text-[#FFFFFF]/65">Property Direct Collections (Cash/UPI/Bank/PG)</div>
          <div className="text-2xl font-extrabold text-[#C9A45C] mt-1">
            {formatInr(propertyCollections)}
          </div>
        </div>
        <div className="glass-panel p-4">
          <div className="text-xs text-[#FFFFFF]/65">OTA Prepaid Escrow Settlements (MMT/Goibibo)</div>
          <div className="text-2xl font-extrabold text-[#E5C785] mt-1">
            {formatInr(otaSettlements)}
          </div>
        </div>
        <div className="glass-panel p-4">
          <div className="text-xs text-[#FFFFFF]/65">Outstanding Receivables</div>
          <div className="text-2xl font-extrabold text-[#FFFFFF] mt-1">
            {formatInr(snapshot.bookings.reduce((s, b) => s + b.balanceAmount, 0))}
          </div>
        </div>
      </div>

      <form onSubmit={handleRecordPayment} className="glass-panel p-4 space-y-3 text-xs">
        <div className="font-bold text-sm text-[#FFFFFF] flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-[#C9A45C]" /> Record Payment &amp; Auto-Issue Receipt
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <select
            value={bookingId}
            onChange={(e) => setBookingId(e.target.value)}
            className="md:col-span-2 bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
          >
            {snapshot.bookings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.bookingCode} — {b.primaryGuestName} (Due: {formatInr(b.balanceAmount)})
              </option>
            ))}
          </select>
          <select
            value={paymentMode}
            onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
            className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
          >
            {["Cash", "UPI", "Bank Transfer", "Payment Gateway", "OTA Prepaid", "OTA Pay-at-Property"].map(
              (m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              )
            )}
          </select>
          <select
            value={paymentType}
            onChange={(e) => setPaymentType(e.target.value as PaymentTransaction["paymentType"])}
            className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
          >
            <option value="ADVANCE">Advance (ADV)</option>
            <option value="BALANCE">Balance (PAY)</option>
            <option value="EXTENSION">Extension (PAY)</option>
          </select>
          <input
            type="number"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount ₹"
            className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={refNo}
            onChange={(e) => setRefNo(e.target.value)}
            placeholder="UTR / UPI / Gateway Reference (optional)"
            className="flex-1 min-w-52 bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF] placeholder:text-[#FFFFFF]/40"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold transition"
          >
            Capture Payment &amp; Generate Receipt
          </button>
        </div>
      </form>

      <div className="glass-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#061A19] text-[#C9A45C] uppercase text-[10px] border-b border-[#C9A45C]/25">
              <tr>
                <th className="p-3">Booking ID</th>
                <th className="p-3">Type</th>
                <th className="p-3">Mode</th>
                <th className="p-3">Settlement Bucket</th>
                <th className="p-3">Reference</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C9A45C]/15">
              {snapshot.payments.map((p) => (
                <tr key={p.id} className="hover:bg-[#0A2B29]/70 transition">
                  <td className="p-3 font-mono font-bold text-[#FFFFFF]">{p.bookingCode}</td>
                  <td className="p-3 text-[#FFFFFF]/80">{p.paymentType}</td>
                  <td className="p-3 text-[#FFFFFF]/90">{p.paymentMode}</td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-semibold border ${
                        p.collectionBucket === "PROPERTY_COLLECTION"
                          ? "border-[#C9A45C] bg-[#C9A45C]/15 text-[#C9A45C]"
                          : "border-[#FFFFFF]/25 bg-[#061A19] text-[#FFFFFF]/80"
                      }`}
                    >
                      {p.collectionBucket.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-[#FFFFFF]/60">{p.referenceNumber || "—"}</td>
                  <td className="p-3 text-[#FFFFFF]/80">{p.status}</td>
                  <td className="p-3 text-right font-bold text-[#FFFFFF]">{formatInr(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function ReceiptsModule({ snapshot, onSnapshotUpdate, onOpenPreview }: FinanceProps) {
  async function handleVoid(receiptId: string, receiptNumber: string) {
    const reason = window.prompt(`Enter audit reason to void ${receiptNumber}:`, "Duplicate entry");
    if (!reason) return;
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "VOID_RECEIPT", receiptId, reason }),
    });
    const data = await res.json();
    if (data.ok) onSnapshotUpdate(data.snapshot, `Receipt ${receiptNumber} voided with audit trail`);
  }

  return (
    <div className="space-y-4">
      <div className="glass-panel p-4">
        <h2 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
          <Receipt className="w-4 h-4 text-[#C9A45C]" /> Folio 10 — Advance &amp; Payment Receipts (ADV / PAY)
        </h2>
        <p className="text-xs text-[#FFFFFF]/65">
          Auto-numbered ADV-YYYY-XXXX &amp; PAY-YYYY-XXXX receipts with instant printable PDF preview and audited voiding.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {snapshot.receipts.map((r) => (
          <div key={r.id} className="glass-panel p-4 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-mono font-bold text-[#C9A45C] text-sm">{r.receiptNumber}</div>
                <div className="text-sm font-bold text-[#FFFFFF]">{r.guestName}</div>
                <div className="text-xs text-[#FFFFFF]/60">
                  {r.bookingCode} • {r.paymentMode}
                </div>
              </div>
              <span
                className={`text-[10px] px-2 py-0.5 border font-bold ${
                  r.status === "ISSUED"
                    ? "border-[#C9A45C] bg-[#C9A45C]/15 text-[#C9A45C]"
                    : "border-[#FFFFFF]/30 bg-[#061A19] text-[#FFFFFF]/60"
                }`}
              >
                {r.status}
              </span>
            </div>

            <div className="text-xl font-extrabold text-[#FFFFFF]">{formatInr(r.amount)}</div>
            {r.voidReason && <div className="text-[11px] text-[#C9A45C]">Voided: {r.voidReason}</div>}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onOpenPreview({ kind: "RECEIPT", doc: r })}
                className="flex-1 py-1.5 px-3 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <FileText className="w-3.5 h-3.5" /> PDF Preview
              </button>
              <button
                type="button"
                onClick={() =>
                  onSnapshotUpdate(
                    snapshot,
                    `Shared ${r.receiptNumber} via WhatsApp to ${r.guestName}`
                  )
                }
                className="py-1.5 px-2.5 border border-[#C9A45C]/35 bg-[#061A19] hover:bg-[#0A2B29] text-[#FFFFFF] text-xs transition"
                title="Share via WhatsApp"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
              {r.status === "ISSUED" && (
                <button
                  type="button"
                  onClick={() => handleVoid(r.id, r.receiptNumber)}
                  className="py-1.5 px-2.5 border border-[#C9A45C]/40 bg-[#061A19] hover:border-[#FFFFFF] text-[#C9A45C] text-xs transition"
                  title="Void Receipt"
                >
                  <Ban className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InvoicesModule({ snapshot, onSnapshotUpdate, onOpenPreview }: FinanceProps) {
  const [invoiceId, setInvoiceId] = useState(snapshot.invoices[0]?.id || "");
  const [amount, setAmount] = useState("200");
  const [reason, setReason] = useState("Early checkout / goodwill adjustment");
  const [refundMode, setRefundMode] = useState("UPI");

  async function handleIssueCn(e: React.FormEvent) {
    e.preventDefault();
    if (!invoiceId) return;
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "ISSUE_CREDIT_NOTE",
        invoiceId,
        amount: Number(amount),
        reason,
        refundMode,
      }),
    });
    const data = await res.json();
    if (data.ok) {
      onSnapshotUpdate(
        data.snapshot,
        `Issued Credit Note ${data.result.creditNote.creditNoteNumber} & Refund ${data.result.refund.refundNumber}`
      );
    }
  }

  return (
    <div className="space-y-4">
      <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-[#C9A45C]" /> Folio 11 — GST Invoices, Credit Notes &amp; Refunds
          </h2>
          <p className="text-xs text-[#FFFFFF]/65">
            Issued invoices (INV-YYYY-XXXX) are immutable (DB trigger locked). Adjustments use Credit Notes (CN) &amp; Refunds (REF).
          </p>
        </div>
        <span className="px-3 py-1 bg-[#061A19] border border-[#C9A45C]/35 text-xs text-[#C9A45C]">
          SAC 996311 • GST 12% (6% CGST + 6% SGST)
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-3">
          {snapshot.invoices.map((inv) => (
            <div key={inv.id} className="glass-panel p-4 space-y-2.5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#C9A45C] text-sm">{inv.invoiceNumber}</span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#C9A45C]/30 bg-[#061A19] text-[10px] text-[#FFFFFF]/80">
                      <Lock className="w-2.5 h-2.5 text-[#C9A45C]" /> Immutable
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#FFFFFF] mt-0.5">{inv.guestName}</div>
                  <div className="text-xs text-[#FFFFFF]/60">{inv.bookingCode}</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-extrabold text-[#FFFFFF]">{formatInr(inv.grandTotal)}</div>
                  <div className="text-[10px] text-[#FFFFFF]/60">
                    Tax: {formatInr(inv.cgstAmount + inv.sgstAmount)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenPreview({ kind: "INVOICE", doc: inv })}
                className="w-full py-2 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] border border-[#C9A45C]/45 text-[#FFFFFF] text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <FileText className="w-3.5 h-3.5" /> Open Printable Tax Invoice ({inv.invoiceNumber})
              </button>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          <form onSubmit={handleIssueCn} className="glass-panel p-4 space-y-3 text-xs">
            <div className="font-bold text-sm text-[#C9A45C] flex items-center gap-2">
              <RefreshCcw className="w-4 h-4" /> Issue Credit Note (CN) &amp; Refund Voucher (REF)
            </div>
            <select
              value={invoiceId}
              onChange={(e) => setInvoiceId(e.target.value)}
              className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            >
              {snapshot.invoices.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.invoiceNumber} — {i.guestName} ({formatInr(i.grandTotal)})
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Credit Amount ₹"
                className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
              />
              <select
                value={refundMode}
                onChange={(e) => setRefundMode(e.target.value)}
                className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for Credit Note"
              className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            />
            <button type="submit" className="px-4 py-2 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold transition">
              Issue Credit Note &amp; Refund
            </button>
          </form>

          <div className="glass-panel p-4 space-y-2 text-xs">
            <div className="font-bold text-[#FFFFFF]">Issued Credit Notes &amp; Refunds</div>
            {snapshot.creditNotes.map((cn) => (
              <div key={cn.id} className="flex justify-between bg-[#061A19] border border-[#C9A45C]/20 p-2">
                <span>
                  <span className="font-mono font-bold text-[#C9A45C]">{cn.creditNoteNumber}</span> →{" "}
                  {cn.invoiceNumber} ({cn.reason})
                </span>
                <span className="font-bold text-[#FFFFFF]">{formatInr(cn.amount)}</span>
              </div>
            ))}
            {snapshot.refunds.map((ref) => (
              <div key={ref.id} className="flex justify-between bg-[#061A19] border border-[#C9A45C]/20 p-2">
                <span>
                  <span className="font-mono font-bold text-[#E5C785]">{ref.refundNumber}</span> ({ref.refundMode})
                </span>
                <span className="font-bold text-[#FFFFFF]">{formatInr(ref.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AccountsModule({ snapshot, onSnapshotUpdate }: FinanceProps) {
  const rec = snapshot.reconciliation;
  const [cat, setCat] = useState("Housekeeping Supplies");
  const [desc, setDesc] = useState("");
  const [amt, setAmt] = useState("350");
  const [mode, setMode] = useState<"Cash" | "UPI" | "Bank Transfer">("Cash");

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "ADD_EXPENSE",
        category: cat,
        description: desc || `${cat} petty cash`,
        amount: Number(amt),
        paymentMode: mode,
      }),
    });
    const data = await res.json();
    if (data.ok) {
      setDesc("");
      onSnapshotUpdate(data.snapshot, "Logged expense & updated shift reconciliation");
    }
  }

  return (
    <div className="space-y-4">
      <div className="glass-panel p-4">
        <h2 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
          <Calculator className="w-4 h-4 text-[#C9A45C]" /> Treasury 12 — Daily Shift Register &amp; Cash Reconciliation
        </h2>
        <p className="text-xs text-[#FFFFFF]/65">
          Shift: {rec.shiftDate} • Cashier: {rec.staffName}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          ["Opening Cash", formatInr(rec.openingCash), "text-[#FFFFFF]"],
          ["Cash Inflows", formatInr(rec.cashInflow), "text-[#C9A45C]"],
          ["UPI / Bank / PG", formatInr(rec.upiInflow + rec.bankInflow + rec.gatewayInflow), "text-[#FFFFFF]"],
          ["OTA Escrow Tracked", formatInr(rec.otaPrepaidTracked), "text-[#E5C785]"],
          ["Cash Refunds", formatInr(rec.refundsCash), "text-[#C9A45C]"],
          ["Cash Expenses", formatInr(rec.expensesCash), "text-[#FFFFFF]/85"],
          ["Expected Closing Cash", formatInr(rec.expectedClosingCash), "text-[#C9A45C]"],
          ["Discrepancy", formatInr(rec.discrepancy), rec.discrepancy === 0 ? "text-[#FFFFFF]" : "text-[#C9A45C]"],
        ].map(([label, val, cls]) => (
          <div key={label} className="glass-panel p-3.5">
            <div className="text-[11px] text-[#FFFFFF]/65">{label}</div>
            <div className={`text-lg font-extrabold mt-1 ${cls}`}>{val}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form onSubmit={handleAddExpense} className="glass-panel p-4 space-y-3 text-xs">
          <div className="font-bold text-sm text-[#FFFFFF] flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#C9A45C]" /> Log Property / Petty Cash Expense
          </div>
          <div className="grid grid-cols-3 gap-2">
            <select
              value={cat}
              onChange={(e) => setCat(e.target.value)}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            >
              <option value="Housekeeping Supplies">Housekeeping Supplies</option>
              <option value="Repairs">Repairs</option>
              <option value="Utilities">Utilities</option>
              <option value="Laundry">Laundry</option>
              <option value="Petty Cash">Petty Cash</option>
            </select>
            <input
              type="number"
              value={amt}
              onChange={(e) => setAmt(e.target.value)}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            />
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as typeof mode)}
              className="bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF]"
            >
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>
          <input
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Description (e.g., Replacement LED bulb)"
            className="w-full bg-[#061A19] border border-[#C9A45C]/30 px-3 py-2 text-[#FFFFFF] placeholder:text-[#FFFFFF]/40"
          />
          <button type="submit" className="px-4 py-2 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-bold transition">
            Record Expense
          </button>
        </form>

        <div className="glass-panel p-4 space-y-2 text-xs">
          <div className="font-bold text-sm text-[#FFFFFF]">Today&apos;s Expense Ledger</div>
          {snapshot.expenses.map((ex) => (
            <div key={ex.id} className="flex justify-between bg-[#061A19] border border-[#C9A45C]/20 p-2.5">
              <div>
                <div className="font-semibold text-[#FFFFFF]">
                  {ex.expenseCode} • {ex.category}
                </div>
                <div className="text-[#FFFFFF]/65">{ex.description}</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-[#C9A45C]">-{formatInr(ex.amount)}</div>
                <div className="text-[10px] text-[#FFFFFF]/60">{ex.paymentMode}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
