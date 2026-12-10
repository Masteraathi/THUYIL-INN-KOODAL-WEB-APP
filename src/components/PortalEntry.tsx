"use client";

import React, { useState } from "react";
import type { StaffSession } from "@/lib/auth";
import type { HostelSnapshot } from "@/types/hostel";
import { AdminApp } from "@/components/AdminApp";
import { LoginShowcase } from "@/components/LoginShowcase";

export function PortalEntry({
  initialSession,
  initialSnapshot,
}: {
  initialSession: StaffSession | null;
  initialSnapshot: HostelSnapshot;
}) {
  const [session, setSession] = useState<StaffSession | null>(initialSession);
  const [snapshot, setSnapshot] = useState<HostelSnapshot>(initialSnapshot);

  if (!session) {
    return (
      <LoginShowcase
        onAuthenticated={async (newSession) => {
          const res = await fetch("/api/snapshot", { cache: "no-store" });
          if (res.ok) {
            setSnapshot(await res.json());
          }
          setSession(newSession);
        }}
      />
    );
  }

  return (
    <AdminApp
      initialSnapshot={snapshot}
      session={session}
      onSignedOut={() => setSession(null)}
    />
  );
}
