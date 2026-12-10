import type { Metadata } from "next";
import "./globals.css";
import { ArchitecturalCursor, ScrollProgressHairline } from "@/components/ArchitecturalMotion";

export const metadata: Metadata = {
  title: "Thuyil Inn Koodal — Architectural Hostel Management | Madurai",
  description:
    "Thuyil Inn Koodal, Madakkulam, Madurai — 3D spatial dormitory management, role-based access, one-time QR verification, and GST compliance.",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased bg-[#06201F] text-[#FFFFFF] selection:bg-[#C9A45C] selection:text-[#06201F]">
        <ScrollProgressHairline />
        <ArchitecturalCursor />
        {children}
      </body>
    </html>
  );
}
