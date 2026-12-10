import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { ArchitecturalReveal } from "@/components/ArchitecturalMotion";

export default function TermsPage() {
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
              <FileText className="w-4 h-4" /> Guest Agreement
            </div>
            <h1 className="text-4xl sm:text-5xl font-normal tracking-[-0.04em] text-[#FFFFFF]">
              Terms &amp; Conditions
            </h1>
            <p className="text-xs text-[#FFFFFF]/65">
              Applies to all bookings across Cabin 1 (Vaigai Courtyard) &amp; Cabin 2 (Koodal Heritage) — Madakkulam, Madurai 625003
            </p>
          </ArchitecturalReveal>

          <div className="space-y-6 text-sm leading-relaxed text-[#FFFFFF]/80">
            <section className="space-y-2">
              <h2 className="font-serif-display text-2xl font-semibold text-[#C9A45C]">
                1. Check-In, Check-Out &amp; Mandatory ID
              </h2>
              <p>
                Standard check-in begins at <strong className="text-[#FFFFFF]">1:00 PM</strong> and check-out is at{" "}
                <strong className="text-[#FFFFFF]">11:00 AM</strong>. Every guest must present an original valid Government ID
                (Aadhaar, Passport, Voter ID, or Driving License; Passport + valid Visa for foreign
                nationals) at physical arrival and confirm via their one-time QR verification pass.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif-display text-2xl font-semibold text-[#C9A45C]">
                2. Dormitory Conduct &amp; Quiet Hours
              </h2>
              <p>
                Quiet hours inside Cabin 1 and Cabin 2 are observed from <strong className="text-[#FFFFFF]">11:00 PM to 7:00 AM</strong>.
                Smoking, vaping, alcohol, and non-registered visitors are strictly prohibited inside
                the sleeping cabins. Guests must occupy only their allocated bunk ID (e.g.,{" "}
                <code className="text-[#C9A45C]">C1-U1</code>) unless an official transfer is approved by Reception.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif-display text-2xl font-semibold text-[#C9A45C]">
                3. Stay Extensions &amp; Bunk Reallocation
              </h2>
              <p>
                Stay extensions are processed under your original Booking ID subject to bunk
                availability. If your current bunk is reserved for an incoming guest, Reception will
                propose an eligible alternative bunk prior to approval.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif-display text-2xl font-semibold text-[#C9A45C]">
                4. Billing, GST &amp; Property Care
              </h2>
              <p>
                Issued GST Tax Invoices (<code className="text-[#C9A45C]">INV-YYYY-XXXX</code>) are final and immutable. Any
                post-checkout adjustments are handled solely via Credit Notes and Refund Vouchers.
                Guests are responsible for damages to bunk fixtures, reading lamps, or lockers.
              </p>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
