import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { ArchitecturalReveal } from "@/components/ArchitecturalMotion";

export default function PrivacyPolicyPage() {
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
              <ShieldCheck className="w-4 h-4" /> Data Protection &amp; Compliance
            </div>
            <h1 className="text-4xl sm:text-5xl font-normal tracking-[-0.04em] text-[#FFFFFF]">
              Privacy Policy
            </h1>
            <p className="text-xs text-[#FFFFFF]/65">
              Effective Date: December 2026 • Thuyil Inn Koodal Hospitality (Madakkulam, Madurai, Tamil Nadu - 625003)
            </p>
          </ArchitecturalReveal>

          <div className="space-y-6 text-sm leading-relaxed text-[#FFFFFF]/80">
            <section className="space-y-2">
              <h2 className="font-serif-display text-2xl font-semibold text-[#C9A45C]">
                1. Information We Collect
              </h2>
              <p>
                To process dormitory reservations, self-check-ins, and statutory guest registration,
                we collect your full legal name, gender, contact number, email address, residential
                address (including State, District, and PIN code), emergency contact, and
                government-issued identity documents (Aadhaar, Passport, Voter ID, or Driving
                License).
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif-display text-2xl font-semibold text-[#C9A45C]">
                2. AES-256-GCM Encryption &amp; Masked UI Display
              </h2>
              <p>
                All government identity numbers and uploaded document references are encrypted at
                rest using AES-256-GCM authenticated encryption. Staff interfaces display masked
                identifiers (such as <code className="text-[#C9A45C]">XXXX-XXXX-4821</code>) by default. Plaintext decryption is
                restricted by Role-Based Access Control (RBAC) to authorized Reception and
                Owner/Admin personnel, and every decryption event is recorded in an immutable
                audit log.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif-display text-2xl font-semibold text-[#C9A45C]">
                3. Statutory Police Guest Registration
              </h2>
              <p>
                Under Tamil Nadu hospitality regulations in Madurai City (Subramaniapuram Police
                Station, Madakkulam Beat jurisdiction), Thuyil Inn Koodal maintains an accurate
                register of actual check-in and check-out timestamps alongside guest identification
                details for authorized law enforcement inspection.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif-display text-2xl font-semibold text-[#C9A45C]">
                4. Retention, Security &amp; Guest Rights
              </h2>
              <p>
                GST invoices and statutory guest registers are retained in compliance with Indian tax
                and hospitality laws. Guests may request corrections to contact details or inquire
                about stored records by contacting{" "}
                <span className="font-semibold text-[#C9A45C]">desk@thuyilinnkoodal.in</span>.
              </p>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
