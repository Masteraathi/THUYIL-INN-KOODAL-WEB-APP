"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Check, Lock, Plus } from "lucide-react";
import type { StaffSession } from "@/lib/auth";
import { ArchitecturalReveal } from "@/components/ArchitecturalMotion";
import { SantalCubeCanvas } from "@/components/SantalCubeCanvas";
import { SiteFooter } from "@/components/SiteFooter";

const ACCESS_TIERS = [
  {
    code: "01",
    role: "OWNER_ADMIN",
    title: "Owner & Admin",
    summary: "Complete 18-Studio operational authority, staff credential editor & police compliance.",
    scopes: [
      "All 18 Studios including Command, 3D Bunk Map & Ledger",
      "Admin-Password-Gated Staff User & Credential Editor",
      "GST Invoices, Credit Notes, Receipt Voiding & Shift Cash",
      "AES-256 Gov ID Decryption & Police Register",
    ],
  },
  {
    code: "02",
    role: "RECEPTION",
    title: "Reception Desk",
    summary: "17-Studio arrival, booking, one-time QR pass generation & daily collection workflow.",
    scopes: [
      "3D Dormitory Check-In, Reallocation Arcs & Extensions",
      "One-Time QR Check-In & Check-Out Pass Generator",
      "Multi-Bed Booking Ledger & Payment Collection",
      "Admin Credentials & Staff RBAC Matrix locked",
    ],
  },
  {
    code: "03",
    role: "HOUSEKEEPING",
    title: "Housekeeping Wing",
    summary: "Focused 5-Studio facility turnaround suite for bed readiness and maintenance.",
    scopes: [
      "Live 3D Bunk Turnover & Status Filter View",
      "4-Stage Housekeeping Kanban & Inspection Queue",
      "Maintenance Defect Logging & 3D Bunk Blocking",
      "Financials, Guest PII & Police Registers hidden",
    ],
  },
];

function ExplodedArchitecturalLayers() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const layer1X = useTransform(scrollYProgress, [0.15, 0.75], [0, -70]);
  const layer2X = useTransform(scrollYProgress, [0.15, 0.75], [0, -22]);
  const layer3X = useTransform(scrollYProgress, [0.15, 0.75], [0, 26]);
  const layer4X = useTransform(scrollYProgress, [0.15, 0.75], [0, 74]);
  const titleOpacity = useTransform(scrollYProgress, [0.2, 0.5], [0.25, 1]);

  return (
    <div
      ref={containerRef}
      className="arch-cols-teal bg-[#06201F] border-b border-[#C9A45C]/25 py-24 px-5 md:px-10 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-5 gap-8 items-center">
        <motion.div style={{ opacity: titleOpacity }} className="md:col-span-2 space-y-3">
          <div className="font-mono-code text-[10px] uppercase tracking-[0.24em] text-[#C9A45C]">
            Detail as Discipline · 04 / 04
          </div>
          <h3 className="text-3xl sm:text-5xl font-normal tracking-[-0.04em] text-[#FFFFFF] leading-tight">
            Intent Before
            <br />
            <span className="text-[#C9A45C]">Structure</span>
          </h3>
          <p className="text-xs sm:text-sm text-[#FFFFFF]/70 max-w-sm leading-relaxed">
            Junctions, permissions, bunks, and audit logs align cleanly into a single operational
            facade — engineered for clarity from top to bottom.
          </p>
        </motion.div>

        {/* Scroll-Exploded 4-Layer Architectural CAD Plates (matching video 0:21–0:23) */}
        <div className="md:col-span-3 relative h-72 sm:h-80 flex items-center justify-center">
          {[
            { x: layer1X, border: "#C9A45C", fill: "rgba(10,43,41,0.92)", label: "01 STRUCTURE" },
            { x: layer2X, border: "#FFFFFF", fill: "rgba(6,32,31,0.75)", label: "02 BUNKS" },
            { x: layer3X, border: "#C9A45C", fill: "rgba(10,43,41,0.65)", label: "03 ACCESS" },
            { x: layer4X, border: "#FFFFFF", fill: "rgba(6,32,31,0.55)", label: "04 LEDGER" },
          ].map((plate, idx) => (
            <motion.div
              key={plate.label}
              style={{ x: plate.x, zIndex: idx + 1 }}
              className="absolute w-44 sm:w-52 h-64 sm:h-72 border flex flex-col justify-between p-4"
              initial={false}
              transition={{ type: "spring", stiffness: 120, damping: 24 }}
            >
              <div
                className="absolute inset-0 -z-10"
                style={{
                  backgroundColor: plate.fill,
                  border: `1px solid ${plate.border}`,
                  transform: "skewY(-6deg)",
                }}
              />
              <div className="font-mono-code text-[9px] tracking-[0.2em] text-[#C9A45C]">
                {plate.label}
              </div>
              <svg viewBox="0 0 120 120" className="w-full h-36 opacity-80">
                <polygon
                  points="60,8 112,60 60,112 8,60"
                  fill="none"
                  stroke={plate.border}
                  strokeWidth="1.2"
                />
                <line x1="60" y1="8" x2="60" y2="112" stroke="#C9A45C" strokeWidth="0.8" />
                <line x1="8" y1="60" x2="112" y2="60" stroke="#C9A45C" strokeWidth="0.8" />
                <rect
                  x="34"
                  y="34"
                  width="52"
                  height="52"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.45"
                  strokeWidth="0.9"
                />
              </svg>
              <div className="h-[1px] w-full bg-[#C9A45C]/40" />
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LoginShowcase({
  onAuthenticated,
}: {
  onAuthenticated?: (session: StaffSession) => void;
}) {
  const [email, setEmail] = useState("");
  const [passcode, setPasscode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [curtainOpen, setCurtainOpen] = useState(false);

  const heroTitleRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroTitleRef,
    offset: ["start end", "end start"],
  });
  const heroTitleScale = useTransform(heroScroll, [0.1, 0.85], [0.92, 1.06]);
  const weShiftX = useTransform(heroScroll, [0, 1], [-18, 18]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), passcode: passcode.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Invalid credentials");
      }
      setCurtainOpen(true);
      setTimeout(() => {
        if (onAuthenticated) {
          onAuthenticated(json.session);
        } else {
          window.location.href = "/";
        }
      }, 450);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#06201F] text-[#FFFFFF] overflow-x-hidden">
      {/* Architectural Transition Curtain */}
      {curtainOpen && (
        <motion.div
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }}
          style={{ transformOrigin: "bottom" }}
          className="fixed inset-0 z-[100] bg-[#06201F] border-t-2 border-[#C9A45C] flex items-center justify-center"
        >
          <div className="text-center space-y-2">
            <div className="text-3xl sm:text-4xl font-normal tracking-[-0.04em] text-[#FFFFFF]">
              THUYIL INN <span className="text-[#C9A45C]">KOODAL</span>
            </div>
            <div className="text-[11px] uppercase tracking-[0.26em] text-[#C9A45C]">
              Entering Workspace
            </div>
          </div>
        </motion.div>
      )}

      {/* Oversized Cropped Wordmark Header (matching video 0:00 frame in Dark Teal + Gold + White) */}
      <div className="bg-[#06201F] overflow-hidden border-b border-[#C9A45C]/30 select-none">
        <div className="text-[21vw] sm:text-[18.5vw] font-bold leading-[0.76] tracking-[-0.06em] text-[#FFFFFF] -mt-[2.5vw] px-2">
          THUY<span className="text-[#C9A45C]">IL</span>
        </div>
      </div>

      {/* 5-Column Vertical-Grid Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#06201F]/95 backdrop-blur-md border-b border-[#C9A45C]/30">
        <div className="grid grid-cols-3 md:grid-cols-6 text-xs">
          <div className="px-5 py-3.5 border-r border-[#C9A45C]/20 flex items-center gap-2 font-medium text-[#FFFFFF]">
            <Plus className="w-4 h-4 stroke-[1.75] text-[#C9A45C]" />
            <span className="hidden sm:inline text-[11px] tracking-tight">Koodal · Madurai</span>
          </div>
          <a
            href="#philosophy"
            className="px-5 py-3.5 border-r border-[#C9A45C]/20 hover:bg-[#0A2B29] transition flex items-center justify-between text-[#FFFFFF]"
          >
            <span>Philosophy</span>
            <span className="hidden lg:inline text-[10px] text-[#C9A45C]">01</span>
          </a>
          <a
            href="#pillars"
            className="hidden md:flex px-5 py-3.5 border-r border-[#C9A45C]/20 hover:bg-[#0A2B29] transition items-center justify-between text-[#FFFFFF]"
          >
            <span>Approach</span>
            <span className="text-[10px] text-[#C9A45C]">02</span>
          </a>
          <a
            href="#access"
            className="hidden md:flex px-5 py-3.5 border-r border-[#C9A45C]/20 hover:bg-[#0A2B29] transition items-center justify-between text-[#FFFFFF]"
          >
            <span>Access Tiers</span>
            <span className="text-[10px] text-[#C9A45C]">03</span>
          </a>
          <Link
            href="/privacy-policy"
            className="hidden md:flex px-5 py-3.5 border-r border-[#C9A45C]/20 hover:bg-[#0A2B29] transition items-center justify-between text-[#FFFFFF]"
          >
            <span>Policies</span>
            <span className="text-[10px] text-[#C9A45C]">04</span>
          </Link>
          <a
            href="#signin"
            data-cursor="SIGN IN"
            className="px-5 py-3.5 bg-[#C9A45C] text-[#06201F] hover:bg-[#DFC07C] transition flex items-center justify-between font-bold"
          >
            <span>Staff Sign In</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </header>

      {/* BAND 1 — Architectural 5-Column Intro (matching 0:01–0:02) */}
      <section
        id="philosophy"
        ref={heroTitleRef}
        className="arch-cols-teal bg-[#06201F] text-[#FFFFFF] border-b border-[#C9A45C]/25"
      >
        <div className="min-h-[58vh] grid grid-cols-1 md:grid-cols-5 px-5 md:px-10 py-20 items-center gap-10">
          <div className="md:col-span-2 text-xs text-[#C9A45C] leading-relaxed uppercase tracking-[0.18em]">
            Bold presence.
            <br />
            Quiet execution.
          </div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="md:col-span-3"
          >
            <h1 className="text-3xl sm:text-5xl font-normal tracking-[-0.035em] leading-[1.08] max-w-xl text-[#FFFFFF]">
              Hostel operations built on uncompromising{" "}
              <span className="text-[#C9A45C]">precision and intent.</span>
            </h1>
          </motion.div>
        </div>

        <motion.div
          style={{ scale: heroTitleScale }}
          className="px-5 md:px-10 pb-20 pt-8 flex justify-center"
        >
          <div className="text-5xl sm:text-7xl lg:text-8xl font-normal tracking-[-0.045em] leading-[0.95] text-center">
            <span className="text-[#FFFFFF]">Architecture</span>
            <br />
            <span className="text-[#C9A45C]">Shapes</span>
            <br />
            <span className="text-[#FFFFFF]">Hospitality</span>
          </div>
        </motion.div>
      </section>

      {/* BAND 2 — 3D Wireframe Typography Lattice (matching 0:03–0:08) */}
      <section className="bg-[#06201F] border-b border-[#C9A45C]/25">
        <SantalCubeCanvas />
      </section>

      {/* BAND 3 — "01 / 03 Bold." -> "02 / 03 Confident." -> "03 / 03 Quiet." (matching 0:09–0:18) */}
      <section id="pillars" className="divide-y divide-[#C9A45C]/25">
        {/* 01 / 03 Bold. */}
        <div className="bg-[#06201F] text-[#FFFFFF] arch-cols-teal px-5 md:px-10 py-24 md:py-32">
          <ArchitecturalReveal className="grid grid-cols-1 md:grid-cols-5 gap-8 items-center">
            <div className="md:col-span-2">
              <div className="text-5xl sm:text-7xl font-normal tracking-[-0.04em] text-[#FFFFFF]">
                Bold<span className="text-[#C9A45C]">.</span>
              </div>
            </div>
            <div className="md:col-span-2 text-sm text-[#FFFFFF]/75 leading-relaxed">
              A clear operational position across 16 orthopedic bunks in Madakkulam, Madurai —
              formed through structural discipline, row-locked allocation, and zero ambiguity.
            </div>
            <div className="text-right font-mono-code text-xs text-[#C9A45C]">01 / 03</div>
          </ArchitecturalReveal>
        </div>

        {/* 02 / 03 Confident. (Perforated grid in Dark Teal + Gold) */}
        <div className="arch-perforated-teal text-[#FFFFFF] px-5 md:px-10 py-24 md:py-32">
          <ArchitecturalReveal className="grid grid-cols-1 md:grid-cols-5 gap-8 items-center">
            <div className="md:col-span-2">
              <div className="text-5xl sm:text-7xl font-normal tracking-[-0.04em] text-[#C9A45C]">
                Confident.
              </div>
            </div>
            <div className="md:col-span-2 text-sm text-[#FFFFFF]/80 leading-relaxed">
              A precise system of role-scoped decisions, where one-time QR passes, GST invoices,
              and statutory police registers resolve reliably at every shift change.
            </div>
            <div className="text-right font-mono-code text-xs text-[#C9A45C]">02 / 03</div>
          </ArchitecturalReveal>
        </div>

        {/* 03 / 03 Quiet. (Millimeter architectural graph paper in Dark Teal + Gold) */}
        <div className="arch-graph-teal text-[#FFFFFF] px-5 md:px-10 py-24 md:py-32 border-b border-[#C9A45C]/25">
          <ArchitecturalReveal className="grid grid-cols-1 md:grid-cols-5 gap-8 items-center">
            <div className="md:col-span-2">
              <div className="text-5xl sm:text-7xl font-normal tracking-[-0.04em] text-[#FFFFFF]">
                Quiet<span className="text-[#C9A45C]">.</span>
              </div>
            </div>
            <div className="md:col-span-2 text-sm text-[#FFFFFF]/75 leading-relaxed">
              A quiet presence, formed through restraint and balance — interfaces engineered for
              human clarity rather than visual noise.
            </div>
            <div className="text-right font-mono-code text-xs text-[#C9A45C]">03 / 03</div>
          </ArchitecturalReveal>
        </div>
      </section>

      {/* BAND 4 — Oversized "WE / SEE HEAR TOUCH FEEL" + Scroll-Exploded CAD Layers (matching 0:19–0:23) */}
      <section className="arch-cols-teal bg-[#0A2B29] text-[#FFFFFF] border-b border-[#C9A45C]/25 py-20 px-5 md:px-10">
        <ArchitecturalReveal className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-5 gap-6 items-start">
          <motion.div
            style={{ x: weShiftX }}
            className="md:col-span-2 text-6xl sm:text-8xl font-normal tracking-[-0.05em] leading-[0.88] text-[#C9A45C]"
          >
            WE
          </motion.div>
          <div className="md:col-span-1 text-xs text-[#FFFFFF]/65 pt-3 uppercase tracking-[0.18em]">
            Our Approach
          </div>
          <div className="md:col-span-2 text-5xl sm:text-7xl font-normal tracking-[-0.05em] leading-[0.9] text-[#FFFFFF]">
            SEE
            <br />
            HEAR
            <br />
            TOUCH
            <br />
            FEEL
          </div>
        </ArchitecturalReveal>
      </section>

      <ExplodedArchitecturalLayers />

      {/* BAND 5 — Role-Based Access Matrix + Staff Sign-In Console */}
      <section
        id="access"
        className="arch-cols-teal bg-[#06201F] text-[#FFFFFF] border-b border-[#C9A45C]/25 py-20 px-5 md:px-10"
      >
        <div id="signin" className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7 Columns: Role Access Matrix */}
          <div className="lg:col-span-7 space-y-4">
            <div className="text-xs uppercase tracking-[0.2em] text-[#C9A45C] font-medium">
              Role-Scoped Workspace Access — Thuyil Inn Koodal, Madurai
            </div>
            <div className="divide-y divide-[#C9A45C]/25 border border-[#C9A45C]/30 bg-[#0A2B29]">
              {ACCESS_TIERS.map((tier) => (
                <div key={tier.role} className="p-6 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="font-mono-code text-xs text-[#C9A45C]">{tier.code}</span>
                      <h3 className="text-xl font-medium tracking-tight text-[#FFFFFF]">
                        {tier.title}
                      </h3>
                    </div>
                    <span className="font-mono-code text-[11px] px-2.5 py-1 bg-[#06201F] border border-[#C9A45C]/40 text-[#C9A45C]">
                      {tier.role}
                    </span>
                  </div>
                  <p className="text-xs text-[#FFFFFF]/70">{tier.summary}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-xs text-[#FFFFFF]/90">
                    {tier.scopes.map((s) => (
                      <div key={s} className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#C9A45C]" />
                        <span>{s}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right 5 Columns: Architectural Staff Sign-In Console */}
          <div className="lg:col-span-5">
            <form
              onSubmit={handleLogin}
              className="border border-[#C9A45C]/45 bg-[#0A2B29] p-7 sm:p-9 space-y-5"
            >
              <div className="border-b border-[#C9A45C]/25 pb-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.2em] text-[#C9A45C]">
                    Staff Authentication
                  </div>
                  <h2 className="text-2xl font-medium tracking-tight text-[#FFFFFF] mt-0.5">
                    Sign In to Workspace
                  </h2>
                </div>
                <Lock className="w-5 h-5 text-[#C9A45C]" />
              </div>

              {error && (
                <div className="p-3 border border-[#C9A45C] bg-[#06201F] text-xs text-[#FFFFFF]">
                  {error}
                </div>
              )}

              <div className="space-y-1.5 text-xs">
                <label className="font-medium text-[#FFFFFF] block">Staff Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter registered staff email"
                  className="w-full border border-[#C9A45C]/35 bg-[#06201F] px-3.5 py-3 text-sm text-[#FFFFFF] placeholder:text-[#FFFFFF]/40 focus:outline-none focus:border-[#FFFFFF]"
                />
              </div>

              <div className="space-y-1.5 text-xs">
                <label className="font-medium text-[#FFFFFF] block">Shift Passcode</label>
                <input
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter shift passcode"
                  className="w-full border border-[#C9A45C]/35 bg-[#06201F] px-3.5 py-3 text-sm text-[#FFFFFF] font-mono-code tracking-widest placeholder:tracking-normal placeholder:text-[#FFFFFF]/40 focus:outline-none focus:border-[#FFFFFF]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                data-cursor="ENTER"
                className="w-full py-3.5 bg-[#C9A45C] hover:bg-[#DFC07C] text-[#06201F] text-sm font-bold flex items-center justify-center gap-2 transition"
              >
                {busy ? "Verifying Credentials..." : "Enter Workspace"}
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-3 border-t border-[#C9A45C]/20 text-[11px] text-[#FFFFFF]/65 flex items-center justify-between">
                <span>Encrypted RBAC Session · Admin Vault Controlled</span>
                <span className="text-[#C9A45C]">Thuyil Inn Koodal</span>
              </div>
            </form>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
