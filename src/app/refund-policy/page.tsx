import Link from "next/link";
import { ArrowLeft, RefreshCcw } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { ArchitecturalReveal } from "@/components/ArchitecturalMotion";

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#06201F] text-[#FFFFFF]">
      <header className="border-b border-[#C9A45C]/30 bg-[#06201F] px-5 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link href="/" className="text-lg font-medium tracking-[-0.02em] text-[#FFFFFF]">
            Thuyil Inn Koodal
          </Link>
          <Link
            href="/"
            className="text-xs text-[#C9A45C] hover:text-[#FFFFFF] inline-flex items-center gap-1 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </Link>
        </div>
      </header>

      <main className="flex-1 bg-[#06201F] text-[#FFFFFF] py-14 px-5 arch-cols-teal">
        <div className="max-w-4xl mx-auto space-y-8 bg-[#0A2B29] border border-[#C9A45C]/30 p-8 sm:p-10">
          <ArchitecturalReveal className="space-y-3 border-b border-[#C9A45C]/25 pb-6">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#C9A45C]">
              <RefreshCcw className="w-4 h-4" /> Cancellations &amp; Credit Notes
            </div>
            <h1 className="text-4xl sm:text-5xl font-normal tracking-[-0.04em] text-[#FFFFFF]">
              Refund &amp; Cancellation Policy
            </h1>
            <p className="text-xs text-[#FFFFFF]/65">
              Transparent settlement rules for Direct, Website, and OTA reservations
            </p>
          </ArchitecturalReveal>

          <div className="space-y-6 text-sm leading-relaxed text-[#FFFFFF]/80">
            <section className="space-y-2">
              <h2 className="font-serif-display text-2xl font-semibold text-[#C9A45C]">
                1. Standard Cancellation Windows (Direct &amp; Website Bookings)
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong className="text-[#FFFFFF]">48+ hours prior to check-in (1:00 PM):</strong> 100% refund of advance
                  payments via original UPI/Bank/Gateway method.
                </li>
                <li>
                  <strong className="text-[#FFFFFF]">24 to 48 hours prior to check-in:</strong> 50% refund or 100% travel
                  credit valid for 90 days.
                </li>
                <li>
                  <strong className="text-[#FFFFFF]">Less than 24 hours or No-Show:</strong> First night tariff is non-refundable;
                  remaining prepaid nights are refunded in full.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif-display text-2xl font-semibold text-[#C9A45C]">
                2. OTA Prepaid Bookings (MakeMyTrip / Goibibo)
              </h2>
              <p>
                Reservations marked as <code className="text-[#C9A45C]">OTA_PREPAID</code> are governed by the settlement and
                cancellation terms of the respective booking platform. Eligible refunds for OTA
                prepaid stays are processed directly through the OTA partner escrow.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif-display text-2xl font-semibold text-[#C9A45C]">
                3. Post-Invoice Adjustments &amp; Refund Vouchers
              </h2>
              <p>
                Once a GST Tax Invoice (<code className="text-[#C9A45C]">INV-YYYY-XXXX</code>) is issued upon checkout, any
                approved early-departure refund or billing adjustment is documented with an official
                Credit Note (<code className="text-[#C9A45C]">CN-YYYY-XXXX</code>) and Refund Voucher (<code className="text-[#C9A45C]">REF-YYYY-XXXX</code>).
                Refunds settle within 3–5 business days via UPI or bank transfer.
              </p>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
