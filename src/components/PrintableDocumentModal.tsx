"use client";

import React from "react";
import { motion } from "framer-motion";
import { Download, Printer, ShieldCheck, X } from "lucide-react";
import type { HostelMaster, InvoiceMaster, PoliceReport, ReceiptMaster } from "@/types/hostel";
import { formatInr } from "@/lib/dates";
import { exportInvoicePdf, exportPoliceReportPdf, exportReceiptPdf } from "@/lib/export-utils";

export type PrintableDocPayload =
  | { kind: "RECEIPT"; doc: ReceiptMaster }
  | { kind: "INVOICE"; doc: InvoiceMaster }
  | { kind: "POLICE_REPORT"; doc: PoliceReport };

export function PrintableDocumentModal({
  payload,
  hostel,
  onClose,
}: {
  payload: PrintableDocPayload | null;
  hostel: HostelMaster;
  onClose: () => void;
}) {
  if (!payload) return null;

  function handleDownloadPdf() {
    if (!payload) return;
    if (payload.kind === "RECEIPT") exportReceiptPdf(payload.doc, hostel);
    else if (payload.kind === "INVOICE") exportInvoicePdf(payload.doc, hostel);
    else exportPoliceReportPdf(payload.doc, hostel);
  }

  return (
    <div
      data-scroll-lock="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030D0C]/78 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-[#FFFFFF] text-[#06201F] shadow-2xl border border-[#C9A45C]/50 overflow-hidden my-auto"
      >
        {/* Modal Action Bar */}
        <div className="no-print flex items-center justify-between px-5 py-3.5 bg-[#06201F] text-[#FFFFFF] border-b border-[#C9A45C]/35">
          <div className="flex items-center gap-2 text-sm font-medium">
            <ShieldCheck className="w-4 h-4 text-[#C9A45C]" />
            <span>
              Live Printable Preview —{" "}
              <span className="font-mono-code text-[#C9A45C]">
                {payload.kind === "RECEIPT"
                  ? payload.doc.receiptNumber
                  : payload.kind === "INVOICE"
                  ? payload.doc.invoiceNumber
                  : payload.doc.reportCode}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-3.5 py-1.5 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] font-semibold text-xs flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" /> Download PDF
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 border border-[#C9A45C]/35 bg-[#0A2B29] hover:border-[#FFFFFF] text-[#FFFFFF] font-semibold text-xs flex items-center gap-1.5 transition"
            >
              <Printer className="w-3.5 h-3.5 text-[#C9A45C]" /> Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 border border-[#C9A45C]/30 bg-[#0A2B29] hover:bg-[#C9A45C] hover:text-[#06201F] text-[#FFFFFF] transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-8 space-y-6 max-h-[82vh] overflow-y-auto bg-[#FFFFFF]">
          <div className="flex flex-wrap justify-between gap-4 border-b-2 border-[#06201F]/20 pb-4">
            <div>
              <h2 className="font-serif-display text-2xl font-bold text-[#06201F]">
                {hostel.name}
              </h2>
              <p className="text-xs text-[#06201F]/75">
                {hostel.legalName} • {hostel.address}, {hostel.city}, {hostel.state} - {hostel.pinCode}
              </p>
              <p className="text-xs text-[#06201F]/75">
                GSTIN: <span className="font-mono-code font-semibold">{hostel.gstin}</span> | PAN:{" "}
                <span className="font-mono-code font-semibold">{hostel.pan}</span> | Ph: {hostel.phone}
              </p>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C9A45C]">
                {payload.kind === "RECEIPT"
                  ? payload.doc.receiptKind === "ADVANCE"
                    ? "Advance Payment Receipt"
                    : "Payment Receipt"
                  : payload.kind === "INVOICE"
                  ? "GST Tax Invoice (Immutable)"
                  : "Police Guest Registration Register"}
              </div>
              <div className="text-lg font-mono-code font-extrabold text-[#06201F] mt-0.5">
                {payload.kind === "RECEIPT"
                  ? payload.doc.receiptNumber
                  : payload.kind === "INVOICE"
                  ? payload.doc.invoiceNumber
                  : payload.doc.reportCode}
              </div>
            </div>
          </div>

          {payload.kind === "RECEIPT" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 bg-[#FFFFFF] p-4 border border-[#C9A45C]/50 text-sm">
                <div>
                  <span className="text-xs text-[#06201F]/65 block">Received From</span>
                  <span className="font-bold text-[#06201F]">{payload.doc.guestName}</span>
                </div>
                <div>
                  <span className="text-xs text-[#06201F]/65 block">Booking Reference</span>
                  <span className="font-mono-code font-bold text-[#06201F]">{payload.doc.bookingCode}</span>
                </div>
                <div>
                  <span className="text-xs text-[#06201F]/65 block">Payment Mode</span>
                  <span className="font-semibold text-[#06201F]">{payload.doc.paymentMode}</span>
                </div>
                <div>
                  <span className="text-xs text-[#06201F]/65 block">Date &amp; Time</span>
                  <span className="text-[#06201F]">{new Date(payload.doc.issuedAt).toLocaleString("en-IN")}</span>
                </div>
              </div>
              <div className="flex items-center justify-between p-4 bg-[#06201F] text-[#FFFFFF] border border-[#C9A45C]/40">
                <span className="text-sm font-semibold">Amount Received</span>
                <span className="text-2xl font-extrabold text-[#C9A45C]">
                  {formatInr(payload.doc.amount)}
                </span>
              </div>
              <div className="text-xs text-[#06201F]/70 pt-6 flex justify-between border-t border-[#06201F]/20">
                <span>Status: {payload.doc.status}</span>
                <span>Authorized Signatory — {hostel.name}</span>
              </div>
            </div>
          )}

          {payload.kind === "INVOICE" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4 text-xs bg-[#FFFFFF] p-4 border border-[#C9A45C]/50">
                <div>
                  <div className="text-[#06201F]/65 font-semibold uppercase">Billed To</div>
                  <div className="text-sm font-bold text-[#06201F] mt-0.5">{payload.doc.guestName}</div>
                  {payload.doc.guestAddress && <div className="text-[#06201F]/75">{payload.doc.guestAddress}</div>}
                </div>
                <div className="text-right">
                  <div className="text-[#06201F]/70">Booking ID: {payload.doc.bookingCode}</div>
                  <div className="text-[#06201F]/70">
                    Issued: {new Date(payload.doc.issuedAt).toLocaleString("en-IN")}
                  </div>
                  <div className="inline-block mt-1 px-2 py-0.5 bg-[#06201F] text-[#C9A45C] font-semibold">
                    IMMUTABLE TAX RECORD
                  </div>
                </div>
              </div>

              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#06201F] text-[#FFFFFF] text-left">
                    <th className="p-2.5">Description</th>
                    <th className="p-2.5">SAC</th>
                    <th className="p-2.5 text-right">Qty</th>
                    <th className="p-2.5 text-right">Rate</th>
                    <th className="p-2.5 text-right">GST</th>
                    <th className="p-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {payload.doc.items.map((item) => (
                    <tr key={item.id} className="border-b border-[#06201F]/15">
                      <td className="p-2.5 font-medium text-[#06201F]">{item.description}</td>
                      <td className="p-2.5 font-mono-code text-[#06201F]">{item.hsnSacCode}</td>
                      <td className="p-2.5 text-right text-[#06201F]">{item.quantity}</td>
                      <td className="p-2.5 text-right text-[#06201F]">{formatInr(item.unitPrice)}</td>
                      <td className="p-2.5 text-right text-[#06201F]">{item.taxRate}%</td>
                      <td className="p-2.5 text-right font-semibold text-[#06201F]">{formatInr(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-end">
                <div className="w-64 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#06201F]/75">Taxable Value:</span>
                    <span className="text-[#06201F]">{formatInr(payload.doc.subTotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#06201F]/75">CGST (6%):</span>
                    <span className="text-[#06201F]">{formatInr(payload.doc.cgstAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#06201F]/75">SGST (6%):</span>
                    <span className="text-[#06201F]">{formatInr(payload.doc.sgstAmount)}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold border-t border-[#C9A45C] pt-2 text-[#06201F]">
                    <span>Grand Total:</span>
                    <span>{formatInr(payload.doc.grandTotal)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {payload.kind === "POLICE_REPORT" && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 bg-[#FFFFFF] p-3.5 border border-[#C9A45C]/50 text-xs">
                <div>
                  <span className="text-[#06201F]/65 block">Jurisdiction</span>
                  <span className="font-bold text-[#06201F]">{hostel.policeStationName}</span>
                </div>
                <div>
                  <span className="text-[#06201F]/65 block">Period ({payload.doc.rangeType})</span>
                  <span className="font-bold text-[#06201F]">
                    {payload.doc.startDate} to {payload.doc.endDate}
                  </span>
                </div>
                <div>
                  <span className="text-[#06201F]/65 block">Version / Status</span>
                  <span className="font-bold text-[#06201F]">
                    v{payload.doc.versionNumber} — {payload.doc.status} ({payload.doc.totalGuests} Guests)
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-[11px] border-collapse">
                  <thead>
                    <tr className="bg-[#06201F] text-[#FFFFFF] text-left">
                      <th className="p-2">S.No</th>
                      <th className="p-2">Guest Name</th>
                      <th className="p-2">Gov ID (Masked)</th>
                      <th className="p-2">Full Address &amp; PIN</th>
                      <th className="p-2">Mobile</th>
                      <th className="p-2">Bed</th>
                      <th className="p-2">Actual Check-In</th>
                      <th className="p-2">Actual Check-Out</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payload.doc.entries.map((entry) => (
                      <tr key={entry.id} className="border-b border-[#06201F]/15 text-[#06201F]">
                        <td className="p-2 font-mono-code">{entry.serialNumber}</td>
                        <td className="p-2 font-semibold">{entry.guestFullName}</td>
                        <td className="p-2 font-mono-code">
                          {entry.idType}: {entry.idNumberMasked}
                        </td>
                        <td className="p-2">
                          {entry.fullAddress}, {entry.district}, {entry.state} - {entry.pinCode}
                        </td>
                        <td className="p-2 font-mono-code">{entry.mobile}</td>
                        <td className="p-2 font-semibold">{entry.cabinBedLabel}</td>
                        <td className="p-2">{new Date(entry.actualCheckin).toLocaleString("en-IN")}</td>
                        <td className="p-2">
                          {entry.actualCheckout
                            ? new Date(entry.actualCheckout).toLocaleString("en-IN")
                            : "IN-HOUSE (Active)"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-6 flex justify-between items-end text-xs border-t border-[#06201F]/20">
                <div className="text-[#06201F]/70">
                  Generated by {payload.doc.generatedBy} • Date-Overlap Query Verified
                </div>
                <div className="text-right">
                  <div className="h-8 w-44 border-b border-[#06201F]/50 mb-1" />
                  <span className="font-semibold text-[#06201F]">Authorized Hostel Manager Stamp &amp; Signature</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
