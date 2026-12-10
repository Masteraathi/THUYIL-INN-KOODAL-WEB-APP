"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import type { HostelMaster, InvoiceMaster, PoliceReport, ReceiptMaster } from "@/types/hostel";

export function exportRowsToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const s = String(val ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join(
    "\n"
  );
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportRowsToExcel(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`);
}

export function exportTableToPdf(
  filename: string,
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const doc = new jsPDF({ orientation: headers.length > 6 ? "landscape" : "portrait" });
  doc.setFontSize(14);
  doc.text(title, 14, 16);
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text(subtitle, 14, 22);

  autoTable(doc, {
    head: [headers],
    body: rows.map((r) => r.map((c) => String(c ?? ""))),
    startY: 28,
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [10, 38, 36] },
  });

  doc.save(filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
}

export function exportReceiptPdf(receipt: ReceiptMaster, hostel: HostelMaster) {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text(hostel.name, 14, 18);
  doc.setFontSize(9);
  doc.text(`${hostel.address}, ${hostel.city}, ${hostel.state} - ${hostel.pinCode}`, 14, 24);
  doc.text(`GSTIN: ${hostel.gstin} | Phone: ${hostel.phone}`, 14, 29);

  doc.setFontSize(13);
  doc.text(
    receipt.receiptKind === "ADVANCE" ? "ADVANCE PAYMENT RECEIPT" : "PAYMENT RECEIPT",
    14,
    42
  );

  autoTable(doc, {
    startY: 48,
    head: [["Field", "Details"]],
    body: [
      ["Receipt Number", receipt.receiptNumber],
      ["Booking ID", receipt.bookingCode],
      ["Guest Name", receipt.guestName],
      ["Payment Mode", receipt.paymentMode],
      ["Amount Received", `INR ${receipt.amount.toLocaleString("en-IN")}`],
      ["Status", receipt.status],
      ["Issued Timestamp", new Date(receipt.issuedAt).toLocaleString("en-IN")],
    ],
    headStyles: { fillColor: [10, 38, 36], textColor: [229, 199, 133] },
  });

  doc.save(`${receipt.receiptNumber}.pdf`);
}

export function exportInvoicePdf(invoice: InvoiceMaster, hostel: HostelMaster) {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text(hostel.legalName, 14, 18);
  doc.setFontSize(9);
  doc.text(`${hostel.name} — ${hostel.address}, ${hostel.city}`, 14, 24);
  doc.text(`GSTIN: ${hostel.gstin} | PAN: ${hostel.pan}`, 14, 29);

  doc.setFontSize(13);
  doc.text(`TAX INVOICE: ${invoice.invoiceNumber}`, 14, 41);
  doc.setFontSize(9);
  doc.text(`Bill To: ${invoice.guestName}`, 14, 48);
  if (invoice.guestAddress) doc.text(invoice.guestAddress, 14, 53);
  doc.text(`Booking Ref: ${invoice.bookingCode} | Issued: ${new Date(invoice.issuedAt).toLocaleDateString("en-IN")}`, 14, 58);

  autoTable(doc, {
    startY: 64,
    head: [["Description", "SAC", "Qty", "Rate", "Tax %", "Total"]],
    body: invoice.items.map((item) => [
      item.description,
      item.hsnSacCode,
      String(item.quantity),
      `INR ${item.unitPrice}`,
      `${item.taxRate}%`,
      `INR ${item.lineTotal}`,
    ]),
    headStyles: { fillColor: [10, 38, 36] },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 110;
  doc.setFontSize(10);
  doc.text(`Sub-Total: INR ${invoice.subTotal}`, 140, finalY + 10);
  doc.text(`CGST (6%): INR ${invoice.cgstAmount}`, 140, finalY + 16);
  doc.text(`SGST (6%): INR ${invoice.sgstAmount}`, 140, finalY + 22);
  doc.setFontSize(11);
  doc.text(`Grand Total: INR ${invoice.grandTotal}`, 140, finalY + 30);

  doc.save(`${invoice.invoiceNumber}.pdf`);
}

export function exportPoliceReportPdf(report: PoliceReport, hostel: HostelMaster) {
  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(14);
  doc.text(`POLICE GUEST REGISTRATION REGISTER — ${hostel.name}`, 14, 15);
  doc.setFontSize(9);
  doc.text(
    `Police Station: ${hostel.policeStationName} (${hostel.policeJurisdiction}) | Address: ${hostel.address}, ${hostel.city}`,
    14,
    21
  );
  doc.text(
    `Report: ${report.reportCode} (v${report.versionNumber} - ${report.status}) | Range: ${report.startDate} to ${report.endDate} | Total Overlapping Stays: ${report.totalGuests}`,
    14,
    26
  );

  autoTable(doc, {
    startY: 32,
    head: [
      [
        "S.No",
        "Guest Full Name",
        "ID Type / Number",
        "Address & PIN",
        "District / State",
        "Mobile",
        "Cabin/Bed",
        "Actual Check-In",
        "Actual Check-Out",
      ],
    ],
    body: report.entries.map((e) => [
      String(e.serialNumber),
      e.guestFullName,
      `${e.idType}: ${e.idNumberMasked}`,
      `${e.fullAddress} - ${e.pinCode}`,
      `${e.district}, ${e.state}`,
      e.mobile,
      e.cabinBedLabel,
      new Date(e.actualCheckin).toLocaleString("en-IN"),
      e.actualCheckout ? new Date(e.actualCheckout).toLocaleString("en-IN") : "IN-HOUSE (Active)",
    ]),
    styles: { fontSize: 7.5, cellPadding: 2 },
    headStyles: { fillColor: [10, 38, 36] },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 160;
  doc.setFontSize(9);
  doc.text("Authorized Hostel Signatory & Stamp:", 14, finalY + 18);
  doc.text("_______________________________", 14, finalY + 26);
  doc.text(`Generated by ${report.generatedBy} on ${new Date(report.createdAt).toLocaleString("en-IN")}`, 14, finalY + 32);

  doc.save(`${report.reportCode}.pdf`);
}
