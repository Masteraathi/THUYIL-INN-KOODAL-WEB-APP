import React from "react";
import Link from "next/link";
import { ArrowUpRight, MapPin, Phone, ShieldCheck } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#C9A45C]/30 bg-[#06201F] text-[#FFFFFF] no-print">
      <div className="max-w-7xl mx-auto px-5 md:px-10 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 border border-[#C9A45C] bg-[#0A2B29] flex items-center justify-center text-[#C9A45C] font-bold text-lg">
              T
            </div>
            <div>
              <div className="text-lg font-medium tracking-tight text-[#FFFFFF]">
                Thuyil Inn Koodal
              </div>
              <div className="text-[10px] uppercase tracking-[0.22em] text-[#C9A45C]">
                Madakkulam • Madurai • TN
              </div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-[#FFFFFF]/70 max-w-sm">
            Backpacker sanctuary in Madurai featuring 16 orthopedic bunk beds across Vaigai Courtyard
            & Koodal Heritage cabins, 3–4 km from Madurai Railway Junction.
          </p>
          <div className="flex flex-wrap gap-4 text-[11px] text-[#FFFFFF]/75 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#C9A45C]" /> 342/4, Plot No. 1, Madakulam Main Rd,
              Madurai 625003
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#C9A45C]" /> +91 98421 62503
            </span>
          </div>
        </div>

        <div className="md:col-span-3 space-y-3">
          <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C9A45C]">
            Operations Desk
          </div>
          <ul className="space-y-2 text-xs text-[#FFFFFF]/85">
            <li>
              <Link href="/" className="hover:text-[#C9A45C] transition inline-flex items-center gap-1">
                Reception & 3D Dormitory OS <ArrowUpRight className="w-3 h-3 text-[#C9A45C]" />
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-[#C9A45C] transition">
                Staff Access Showcase
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-4 space-y-3">
          <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C9A45C]">
            Compliance & Policies
          </div>
          <ul className="space-y-2 text-xs text-[#FFFFFF]/85">
            <li>
              <Link href="/privacy-policy" className="hover:text-[#C9A45C] transition">
                Privacy Policy (AES-256 ID Vault & Police Compliance)
              </Link>
            </li>
            <li>
              <Link href="/terms-and-conditions" className="hover:text-[#C9A45C] transition">
                Terms & Conditions (House Rules & Stay Conduct)
              </Link>
            </li>
            <li>
              <Link href="/refund-policy" className="hover:text-[#C9A45C] transition">
                Refund & Cancellation Policy
              </Link>
            </li>
          </ul>
          <div className="pt-2 inline-flex items-center gap-2 text-[11px] text-[#FFFFFF]/75">
            <ShieldCheck className="w-4 h-4 text-[#C9A45C]" />
            GSTIN: 33AABCT6250M1Z4 • Thuyil Inn Koodal Hospitality
          </div>
        </div>
      </div>

      <div className="border-t border-[#C9A45C]/20 py-5 px-5 md:px-10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#FFFFFF]/65">
          <span>© {new Date().getFullYear()} Thuyil Inn Koodal Hospitality, Madurai. All rights reserved.</span>
          <div className="flex items-center gap-5">
            <Link href="/privacy-policy" className="hover:text-[#C9A45C] transition">
              Privacy Policy
            </Link>
            <Link href="/terms-and-conditions" className="hover:text-[#C9A45C] transition">
              Terms & Conditions
            </Link>
            <Link href="/refund-policy" className="hover:text-[#C9A45C] transition">
              Refund Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
