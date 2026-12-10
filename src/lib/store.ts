import crypto from "node:crypto";
import { INITIAL_STAFF_PASSCODE, hashPasscode, verifyPasscodeConstantTime } from "@/lib/auth";
import { decryptGovId, encryptGovId, maskGovId } from "@/lib/crypto";
import { addDays, diffNights, formatBookingDateCode, rangesOverlap, todayIso } from "@/lib/dates";
import { publishHostelEvent } from "@/lib/events";
import {
  sanitizeDateIso,
  sanitizeEmail,
  sanitizeGovIdNumber,
  sanitizePhone,
  sanitizePinCode,
  sanitizeText,
} from "@/lib/sanitize";
import { createInitialSeedState, type SeedDatabaseState } from "@/lib/seed-data";
import { isPgConfigured, loadPgRuntimeSnapshot, savePgRuntimeSnapshot } from "@/lib/pg";
import type {
  AuditLog,
  BedAllocation,
  BedSnapshot,
  BedVisualStatus,
  BookingMaster,
  BookingSource,
  CheckinCheckoutRecord,
  CreditNote,
  ExpenseRecord,
  GuestMaster,
  HostelSnapshot,
  HousekeepingTask,
  IdType,
  InvoiceMaster,
  MaintenanceRecord,
  NotificationRecord,
  PaymentMode,
  PaymentTransaction,
  PoliceReport,
  PoliceReportEntry,
  QrPassToken,
  ReceiptMaster,
  RefundRecord,
  StaffRole,
  StayExtension,
} from "@/types/hostel";

const globalForStore = globalThis as unknown as {
  __hostelStoreState?: SeedDatabaseState;
  __hostelBedLocks?: Map<string, Promise<void>>;
  __hostelStoreLoaded?: boolean;
  __hostelPgWriteQueue?: Promise<void>;
};

export async function persistStoreToPg(): Promise<void> {
  if (!isPgConfigured()) return;
  const run = async () => {
    const state = getState();
    const passcodes = Object.fromEntries(getPasscodeMap().entries());
    await savePgRuntimeSnapshot(state, passcodes);
  };
  const next = (globalForStore.__hostelPgWriteQueue ?? Promise.resolve()).then(run, run);
  globalForStore.__hostelPgWriteQueue = next;
  await next;
}

export async function ensureStoreLoaded(forceRefresh = false): Promise<void> {
  if (!isPgConfigured()) {
    getState();
    getPasscodeMap();
    return;
  }
  if (globalForStore.__hostelPgWriteQueue) {
    await globalForStore.__hostelPgWriteQueue;
  }
  if (!forceRefresh && globalForStore.__hostelStoreLoaded && globalForStore.__hostelStoreState) {
    return;
  }
  const remote = await loadPgRuntimeSnapshot();
  if (remote) {
    globalForStore.__hostelStoreState = remote.state;
    const map = new Map<string, string>();
    for (const u of remote.state.staffUsers) {
      const existing = remote.passcodes[u.id];
      const fallbackCode =
        u.roleName === "OWNER_ADMIN"
          ? process.env.STAFF_ADMIN_PASSCODE || INITIAL_STAFF_PASSCODE
          : INITIAL_STAFF_PASSCODE;
      map.set(u.id, existing || hashPasscode(fallbackCode));
    }
    globalForPasscodes.__hostelStaffPasscodes = map;
  } else {
    const initial = getState();
    const passcodes = Object.fromEntries(getPasscodeMap().entries());
    await savePgRuntimeSnapshot(initial, passcodes);
  }
  globalForStore.__hostelStoreLoaded = true;
}

function getState(): SeedDatabaseState {
  if (!globalForStore.__hostelStoreState) {
    globalForStore.__hostelStoreState = createInitialSeedState();
  }
  return globalForStore.__hostelStoreState;
}

function getLocks(): Map<string, Promise<void>> {
  if (!globalForStore.__hostelBedLocks) {
    globalForStore.__hostelBedLocks = new Map();
  }
  return globalForStore.__hostelBedLocks;
}

/**
 * Serializes concurrent mutations targeting the same bed(s) to mirror
 * PostgreSQL SELECT ... FOR UPDATE row-level locking.
 */
async function withBedLocks<T>(bedIds: string[], fn: () => Promise<T> | T): Promise<T> {
  const sorted = Array.from(new Set(bedIds)).sort();
  const locks = getLocks();

  // Acquire locks in deterministic order to avoid deadlocks
  const releases: Array<() => void> = [];
  for (const bedId of sorted) {
    while (locks.has(bedId)) {
      await locks.get(bedId);
    }
    let release!: () => void;
    const lockPromise = new Promise<void>((res) => {
      release = res;
    });
    locks.set(bedId, lockPromise);
    releases.push(() => {
      locks.delete(bedId);
      release();
    });
  }

  try {
    return await fn();
  } finally {
    for (const rel of releases) rel();
  }
}

function nextSeq(prefix: string, pad = 4): string {
  const state = getState();
  const next = (state.sequences[prefix] ?? 0) + 1;
  state.sequences[prefix] = next;
  return String(next).padStart(pad, "0");
}

function appendAudit(
  actorName: string,
  actorRole: StaffRole,
  action: string,
  entityType: string,
  entityId: string,
  details: Record<string, unknown>
): void {
  const state = getState();
  const entry: AuditLog = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actorId: `staff-${actorRole.toLowerCase()}`,
    actorName,
    actorRole,
    action,
    entityType,
    entityId,
    details,
    createdAt: new Date().toISOString(),
  };
  state.auditLogs.unshift(entry);
  if (isPgConfigured()) {
    void persistStoreToPg();
  }
}

export function recordSecurityProbe(
  action: string,
  endpoint: string,
  details: Record<string, unknown>
): void {
  appendAudit("Security Firewall", "OWNER_ADMIN", action, "SECURITY", endpoint, details);
}

function appendNotification(
  channel: NotificationRecord["channel"],
  recipient: string,
  templateKey: string,
  subject: string,
  messageBody: string,
  bookingCode?: string
): void {
  const state = getState();
  state.notifications.unshift({
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    channel,
    recipient,
    templateKey,
    subject,
    messageBody,
    status: "SENT",
    bookingCode,
    createdAt: new Date().toISOString(),
  });
}

function recalculateReconciliation(state: SeedDatabaseState): void {
  const today = todayIso();
  const todaysPayments = state.payments.filter(
    (p) => p.status === "CAPTURED" && p.paidAt.slice(0, 10) === today
  );
  const cashInflow = todaysPayments
    .filter((p) => p.paymentMode === "Cash")
    .reduce((sum, p) => sum + p.amount, 0);
  const upiInflow = todaysPayments
    .filter((p) => p.paymentMode === "UPI")
    .reduce((sum, p) => sum + p.amount, 0);
  const bankInflow = todaysPayments
    .filter((p) => p.paymentMode === "Bank Transfer")
    .reduce((sum, p) => sum + p.amount, 0);
  const gatewayInflow = todaysPayments
    .filter((p) => p.paymentMode === "Payment Gateway")
    .reduce((sum, p) => sum + p.amount, 0);

  const refundsCash = state.refunds
    .filter((r) => r.refundMode === "Cash" && r.refundedAt.slice(0, 10) === today)
    .reduce((sum, r) => sum + r.amount, 0);
  const expensesCash = state.expenses
    .filter((e) => e.paymentMode === "Cash" && e.expenseDate.slice(0, 10) === today)
    .reduce((sum, e) => sum + e.amount, 0);

  const openingCash = state.reconciliation.openingCash;
  const expectedClosingCash = openingCash + cashInflow - refundsCash - expensesCash;
  state.reconciliation = {
    ...state.reconciliation,
    shiftDate: today,
    cashInflow,
    upiInflow,
    bankInflow,
    gatewayInflow,
    refundsCash,
    expensesCash,
    expectedClosingCash,
    actualCountedCash: expectedClosingCash,
    discrepancy: 0,
  };
}

export function getSnapshot(targetDate?: string): HostelSnapshot {
  const state = getState();
  const today = todayIso();
  const effectiveDate = targetDate || today;
  const isToday = effectiveDate === today;

  // Expire active transfer arc after 8 seconds
  if (state.activeTransferArc) {
    const ageMs = Date.now() - new Date(state.activeTransferArc.timestamp).getTime();
    if (ageMs > 8000) {
      state.activeTransferArc = undefined;
    }
  }

  const beds: BedSnapshot[] = state.beds.map((bed) => {
    const activeAlloc = state.allocations.find(
      (a) =>
        a.bedId === bed.id &&
        (a.allocationState === "ACTIVE" || a.allocationState === "RESERVED") &&
        a.startDate <= effectiveDate &&
        effectiveDate < a.endDate
    );

    const booking = activeAlloc
      ? state.bookings.find((b) => b.id === activeAlloc.bookingId)
      : undefined;
    const guest = activeAlloc
      ? state.guests.find((g) => g.id === activeAlloc.guestId)
      : undefined;

    const hkTask = state.housekeepingTasks.find(
      (t) => t.bedId === bed.id && t.status !== "CLEAN_READY"
    );
    const maint = state.maintenanceRecords.find(
      (m) => m.bedId === bed.id && m.status !== "RESOLVED" && m.blocksBed
    );

    let visualStatus: BedVisualStatus = "AVAILABLE";
    if (bed.operationalState === "MAINTENANCE_BLOCKED" || maint) {
      visualStatus = "MAINTENANCE_BLOCKED";
    } else if (isToday && bed.operationalState === "CLEANING_PENDING") {
      visualStatus = "CLEANING_PENDING";
    } else if (isToday && bed.operationalState === "CLEANING_IN_PROGRESS") {
      visualStatus = "CLEANING_IN_PROGRESS";
    } else if (isToday && bed.operationalState === "INSPECTION_PENDING") {
      visualStatus = "INSPECTION_PENDING";
    } else if (activeAlloc && guest) {
      if (activeAlloc.allocationState === "ACTIVE") {
        visualStatus = guest.gender === "FEMALE" ? "OCCUPIED_FEMALE" : "OCCUPIED_MALE";
      } else {
        visualStatus = "RESERVED";
      }
    }

    const transferHistory = state.transfers.filter(
      (t) => t.fromBedId === bed.id || t.toBedId === bed.id
    );
    const extensionHistory = booking
      ? state.extensions.filter((e) => e.bookingId === booking.id)
      : [];

    return {
      bed,
      visualStatus,
      allocation: activeAlloc,
      booking,
      guest,
      housekeepingTask: hkTask,
      maintenanceRecord: maint,
      transferHistory,
      extensionHistory,
    };
  });

  recalculateReconciliation(state);

  return {
    targetDate: effectiveDate,
    hostel: state.hostel,
    cabins: state.cabins,
    beds,
    bookings: state.bookings,
    guests: state.guests,
    allocations: state.allocations,
    extensions: state.extensions,
    transfers: state.transfers,
    checkins: state.checkins,
    payments: state.payments,
    receipts: state.receipts,
    invoices: state.invoices,
    creditNotes: state.creditNotes,
    refunds: state.refunds,
    housekeepingTasks: state.housekeepingTasks,
    maintenanceRecords: state.maintenanceRecords,
    notifications: state.notifications,
    policeReports: state.policeReports,
    staffUsers: state.staffUsers,
    permissions: state.permissions,
    auditLogs: state.auditLogs,
    expenses: state.expenses,
    reconciliation: state.reconciliation,
    qrPasses: state.qrPasses,
    activeTransferArc: state.activeTransferArc,
  };
}

export interface CreateBookingInput {
  source: BookingSource;
  otaReference?: string;
  checkInDate: string;
  checkOutDate: string;
  bedCodes: string[];
  guest: {
    fullName: string;
    gender: "MALE" | "FEMALE" | "OTHER";
    mobile: string;
    email?: string;
    addressLine: string;
    city: string;
    district: string;
    state: string;
    pinCode: string;
    idType: IdType;
    idNumber: string;
    nationality?: string;
  };
  advanceAmount?: number;
  paymentMode?: PaymentMode;
  immediateCheckin?: boolean;
  otaCollectionMode?: "OTA_PREPAID" | "PAY_AT_PROPERTY";
  notes?: string;
  actorName?: string;
}

export async function createBookingWithAllocation(input: CreateBookingInput) {
  const state = getState();
  const cleanCheckIn = sanitizeDateIso(input.checkInDate, todayIso());
  const cleanCheckOut = sanitizeDateIso(input.checkOutDate, addDays(cleanCheckIn, 1));
  const cleanName = sanitizeText(input.guest.fullName, 120);
  const cleanMobile = sanitizePhone(input.guest.mobile);
  const cleanIdNum = sanitizeGovIdNumber(input.guest.idNumber);
  if (!cleanName || !cleanMobile || !cleanIdNum) {
    throw new Error("Guest name, mobile number, and government ID number are required.");
  }

  const targetBeds = input.bedCodes.map((code) => {
    const b = state.beds.find((x) => x.bedCode === code);
    if (!b) throw new Error(`Bed ${code} not found`);
    return b;
  });

  if (targetBeds.length === 0) {
    throw new Error("At least one bed must be selected");
  }
  if (cleanCheckOut <= cleanCheckIn) {
    throw new Error("Check-out date must be after check-in date");
  }

  return withBedLocks(
    targetBeds.map((b) => b.id),
    () => {
      // Check operational state & overlap for every bed
      for (const bed of targetBeds) {
        if (bed.operationalState === "MAINTENANCE_BLOCKED") {
          throw new Error(`Bed ${bed.bedCode} is blocked for maintenance.`);
        }
        if (input.immediateCheckin && bed.operationalState !== "READY") {
          throw new Error(
            `Bed ${bed.bedCode} is ${bed.operationalState}. Housekeeping must clear it to READY before check-in.`
          );
        }
        const conflict = state.allocations.find(
          (a) =>
            a.bedId === bed.id &&
            (a.allocationState === "ACTIVE" || a.allocationState === "RESERVED") &&
            rangesOverlap(a.startDate, a.endDate, cleanCheckIn, cleanCheckOut)
        );
        if (conflict) {
          throw new Error(
            `Double-booking prevented: Bed ${bed.bedCode} is already allocated (${conflict.startDate} to ${conflict.endDate}).`
          );
        }
      }

      // Guest deduplication by mobile
      let guest = state.guests.find((g) => g.mobile.trim() === cleanMobile);
      if (!guest) {
        const guestCode = `GST-${nextSeq("GST", 4)}`;
        guest = {
          id: `guest-${Date.now()}`,
          permanentGuestCode: guestCode,
          fullName: cleanName,
          gender: input.guest.gender,
          nationality: sanitizeText(input.guest.nationality || "Indian", 64) || "Indian",
          mobile: cleanMobile,
          email: sanitizeEmail(input.guest.email),
          addressLine: sanitizeText(input.guest.addressLine, 200) || "Registered at Front Desk",
          city: sanitizeText(input.guest.city, 80) || "Madurai",
          district: sanitizeText(input.guest.district, 80) || "Madurai",
          state: sanitizeText(input.guest.state, 80) || "Tamil Nadu",
          pinCode: sanitizePinCode(input.guest.pinCode) || "625003",
          idType: input.guest.idType,
          idNumberEncrypted: encryptGovId(cleanIdNum),
          idNumberMasked: maskGovId(input.guest.idType, cleanIdNum),
          verificationStatus: input.immediateCheckin ? "VERIFIED" : "PENDING",
          totalStays: input.immediateCheckin ? 1 : 0,
          createdAt: new Date().toISOString(),
        };
        state.guests.unshift(guest);
      }

      const nights = diffNights(cleanCheckIn, cleanCheckOut);
      const baseTotal = targetBeds.reduce((sum, b) => sum + b.baseTariff * nights, 0);
      const taxAmount = Math.round(baseTotal * 0.12);
      const totalAmount = baseTotal + taxAmount;
      const advance = Math.min(input.advanceAmount ?? 0, totalAmount);
      const balanceAmount = Math.max(0, totalAmount - advance);

      const bookingCode = `HOST-${formatBookingDateCode(cleanCheckIn)}-${nextSeq("HOST", 3)}`;
      let status: BookingMaster["status"] = "Confirmed";
      if (input.immediateCheckin) status = "Checked-in";
      else if (advance > 0 && balanceAmount > 0) status = "Partially Paid";

      const booking: BookingMaster = {
        id: `bkg-${Date.now()}`,
        bookingCode,
        source: input.source,
        otaReference: sanitizeText(input.otaReference, 64) || undefined,
        status,
        primaryGuestId: guest.id,
        primaryGuestName: guest.fullName,
        primaryMobile: guest.mobile,
        primaryEmail: guest.email,
        checkInDate: cleanCheckIn,
        checkOutDate: cleanCheckOut,
        nights,
        bedCount: targetBeds.length,
        totalAmount,
        taxAmount,
        paidAmount: advance,
        balanceAmount,
        otaCollectionMode: input.otaCollectionMode ?? "PAY_AT_PROPERTY",
        selfCheckinToken: `chk-${bookingCode.toLowerCase()}`,
        selfCheckinStatus: input.immediateCheckin ? "APPROVED" : "NOT_STARTED",
        rulesAccepted: Boolean(input.immediateCheckin),
        digitalSignature: input.immediateCheckin ? guest.fullName : undefined,
        notes: input.notes,
        createdAt: new Date().toISOString(),
      };
      state.bookings.unshift(booking);

      for (const bed of targetBeds) {
        const alloc: BedAllocation = {
          id: `alloc-${Date.now()}-${bed.bedCode}`,
          bookingId: booking.id,
          bedId: bed.id,
          bedCode: bed.bedCode,
          guestId: guest.id,
          startDate: cleanCheckIn,
          endDate: cleanCheckOut,
          allocationState: input.immediateCheckin ? "ACTIVE" : "RESERVED",
          nightlyRate: bed.baseTariff,
          createdAt: new Date().toISOString(),
        };
        state.allocations.push(alloc);

        if (input.immediateCheckin) {
          state.checkins.unshift({
            id: `chk-${Date.now()}-${bed.bedCode}`,
            bookingId: booking.id,
            bookingCode: booking.bookingCode,
            guestId: guest.id,
            bedCode: bed.bedCode,
            cabinCode: bed.cabinCode,
            actualCheckin: new Date().toISOString(),
            actualCheckout: null,
            checkinMethod: "RECEPTION",
            digitalSignature: guest.fullName,
            rulesAccepted: true,
            verifiedByStaff: input.actorName || "Neha Kapoor",
          });
        }
      }

      if (advance > 0) {
        const mode: PaymentMode = input.paymentMode || "UPI";
        const paymentId = `pay-${Date.now()}`;
        const payment: PaymentTransaction = {
          id: paymentId,
          bookingId: booking.id,
          bookingCode: booking.bookingCode,
          paymentType: "ADVANCE",
          paymentMode: mode,
          collectionBucket:
            mode === "OTA Prepaid" ? "OTA_SETTLEMENT" : "PROPERTY_COLLECTION",
          amount: advance,
          referenceNumber: `${mode.toUpperCase().replace(/\s+/g, "")}-${Date.now().toString().slice(-6)}`,
          receivedBy: input.actorName || "Neha Kapoor",
          status: "CAPTURED",
          paidAt: new Date().toISOString(),
        };
        state.payments.unshift(payment);

        const receiptNumber = `ADV-2026-${nextSeq("ADV", 4)}`;
        const receipt: ReceiptMaster = {
          id: `rcpt-${Date.now()}`,
          receiptNumber,
          receiptKind: "ADVANCE",
          bookingId: booking.id,
          bookingCode: booking.bookingCode,
          paymentId,
          guestName: guest.fullName,
          amount: advance,
          paymentMode: mode,
          status: "ISSUED",
          issuedAt: new Date().toISOString(),
        };
        state.receipts.unshift(receipt);
      }

      appendAudit(
        input.actorName || "Neha Kapoor",
        "RECEPTION",
        input.immediateCheckin ? "WALKIN_CHECKIN_CREATED" : "BOOKING_CREATED",
        "BOOKING",
        booking.bookingCode,
        { beds: input.bedCodes, totalAmount, advance }
      );

      appendNotification(
        "WHATSAPP",
        guest.mobile,
        "BOOKING_CONFIRMED",
        `Booking ${booking.bookingCode} Confirmed`,
        `Hi ${guest.fullName}, your bunk (${input.bedCodes.join(", ")}) at Thuyil Inn Koodal, Madurai is confirmed for ${input.checkInDate} to ${input.checkOutDate}.`,
        booking.bookingCode
      );

      publishHostelEvent("BOOKING_UPDATED", { bookingCode: booking.bookingCode });
      return booking;
    }
  );
}

export async function reallocateBed(params: {
  bookingId: string;
  fromBedCode: string;
  toBedCode: string;
  reason: string;
  actorName?: string;
}) {
  const state = getState();
  const fromBed = state.beds.find((b) => b.bedCode === params.fromBedCode);
  const toBed = state.beds.find((b) => b.bedCode === params.toBedCode);
  const booking = state.bookings.find((b) => b.id === params.bookingId);
  if (!fromBed || !toBed || !booking) {
    throw new Error("Invalid booking or bed code for reallocation");
  }
  if (fromBed.id === toBed.id) {
    throw new Error("Target bed must differ from current bed");
  }

  return withBedLocks([fromBed.id, toBed.id], () => {
    if (toBed.operationalState !== "READY") {
      throw new Error(`Target bed ${toBed.bedCode} is ${toBed.operationalState}, not READY`);
    }

    const currentAlloc = state.allocations.find(
      (a) =>
        a.bookingId === booking.id &&
        a.bedId === fromBed.id &&
        (a.allocationState === "ACTIVE" || a.allocationState === "RESERVED")
    );
    if (!currentAlloc) {
      throw new Error(`No active/reserved allocation found on ${fromBed.bedCode}`);
    }

    const conflict = state.allocations.find(
      (a) =>
        a.bedId === toBed.id &&
        (a.allocationState === "ACTIVE" || a.allocationState === "RESERVED") &&
        rangesOverlap(a.startDate, a.endDate, currentAlloc.startDate, currentAlloc.endDate)
    );
    if (conflict) {
      throw new Error(`Double-booking prevented: ${toBed.bedCode} is occupied during those dates.`);
    }

    const wasActive = currentAlloc.allocationState === "ACTIVE";
    currentAlloc.allocationState = "TRANSFERRED";

    const newAlloc: BedAllocation = {
      id: `alloc-${Date.now()}`,
      bookingId: booking.id,
      bedId: toBed.id,
      bedCode: toBed.bedCode,
      guestId: currentAlloc.guestId,
      startDate: currentAlloc.startDate,
      endDate: currentAlloc.endDate,
      allocationState: wasActive ? "ACTIVE" : "RESERVED",
      nightlyRate: toBed.baseTariff,
      createdAt: new Date().toISOString(),
    };
    state.allocations.push(newAlloc);

    if (wasActive) {
      const openCheckin = state.checkins.find(
        (c) => c.bookingId === booking.id && c.bedCode === fromBed.bedCode && !c.actualCheckout
      );
      if (openCheckin) {
        openCheckin.bedCode = toBed.bedCode;
        openCheckin.cabinCode = toBed.cabinCode;
      }
      // Former bed requires linen change / cleaning
      fromBed.operationalState = "CLEANING_PENDING";
      state.housekeepingTasks.unshift({
        id: `hk-${Date.now()}`,
        bedId: fromBed.id,
        bedCode: fromBed.bedCode,
        cabinCode: fromBed.cabinCode,
        taskType: "LINEN_CHANGE",
        status: "CLEANING_PENDING",
        assignedTo: "Ramesh Thapa",
        checklist: {
          linenChanged: false,
          mattressSanitized: false,
          lockerCleaned: false,
          lampAndSocketChecked: false,
        },
        notes: `Guest transferred to ${toBed.bedCode}`,
        createdAt: new Date().toISOString(),
      });
    }

    const guest = state.guests.find((g) => g.id === currentAlloc.guestId);
    state.transfers.unshift({
      id: `trf-${Date.now()}`,
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      guestId: currentAlloc.guestId,
      guestName: guest?.fullName || booking.primaryGuestName,
      fromBedId: fromBed.id,
      fromBedCode: fromBed.bedCode,
      toBedId: toBed.id,
      toBedCode: toBed.bedCode,
      transferDate: new Date().toISOString(),
      reason: params.reason || "Desk Reallocation",
      performedBy: params.actorName || "Neha Kapoor",
    });

    state.activeTransferArc = {
      fromBedCode: fromBed.bedCode,
      toBedCode: toBed.bedCode,
      guestName: guest?.fullName || booking.primaryGuestName,
      timestamp: new Date().toISOString(),
    };

    appendAudit(
      params.actorName || "Neha Kapoor",
      "RECEPTION",
      "BED_REALLOCATED",
      "BED_TRANSFER",
      booking.bookingCode,
      { fromBedCode: fromBed.bedCode, toBedCode: toBed.bedCode, reason: params.reason }
    );

    publishHostelEvent("BED_REALLOCATED", {
      fromBedCode: fromBed.bedCode,
      toBedCode: toBed.bedCode,
      bookingCode: booking.bookingCode,
    });
    return { fromBedCode: fromBed.bedCode, toBedCode: toBed.bedCode };
  });
}

export async function extendStay(params: {
  bookingId: string;
  requestedEndDate: string;
  alternativeBedCode?: string;
  approveImmediately?: boolean;
  actorName?: string;
}) {
  const state = getState();
  const booking = state.bookings.find((b) => b.id === params.bookingId);
  if (!booking) throw new Error("Booking not found");
  if (params.requestedEndDate <= booking.checkOutDate) {
    throw new Error("New checkout date must be later than current checkout date");
  }

  const currentAlloc = state.allocations.find(
    (a) =>
      a.bookingId === booking.id &&
      (a.allocationState === "ACTIVE" || a.allocationState === "RESERVED")
  );
  if (!currentAlloc) throw new Error("No active allocation found for booking");

  const currentBed = state.beds.find((b) => b.id === currentAlloc.bedId)!;
  const altBed = params.alternativeBedCode
    ? state.beds.find((b) => b.bedCode === params.alternativeBedCode)
    : undefined;

  const lockIds = altBed ? [currentBed.id, altBed.id] : [currentBed.id];

  return withBedLocks(lockIds, () => {
    const extStart = booking.checkOutDate;
    const extEnd = params.requestedEndDate;
    const sameBedConflict = state.allocations.find(
      (a) =>
        a.id !== currentAlloc.id &&
        a.bedId === currentBed.id &&
        (a.allocationState === "ACTIVE" || a.allocationState === "RESERVED") &&
        rangesOverlap(a.startDate, a.endDate, extStart, extEnd)
    );

    const sameBedAvailable = !sameBedConflict && currentBed.operationalState !== "MAINTENANCE_BLOCKED";

    // Find eligible alternative beds if same bed is occupied
    const eligibleAlternatives = state.beds
      .filter((candidate) => {
        if (candidate.id === currentBed.id || candidate.operationalState !== "READY") return false;
        return !state.allocations.some(
          (a) =>
            a.bedId === candidate.id &&
            (a.allocationState === "ACTIVE" || a.allocationState === "RESERVED") &&
            rangesOverlap(a.startDate, a.endDate, extStart, extEnd)
        );
      })
      .map((b) => b.bedCode);

    const extraNights = diffNights(extStart, extEnd);
    const chosenBed = sameBedAvailable ? currentBed : altBed;
    const nightlyRate = chosenBed ? chosenBed.baseTariff : currentBed.baseTariff;
    const extraBase = nightlyRate * extraNights;
    const extraTax = Math.round(extraBase * 0.12);
    const extraCharge = extraBase + extraTax;

    if (params.approveImmediately !== false) {
      if (!sameBedAvailable && !altBed) {
        return {
          status: "NEEDS_ALTERNATIVE" as const,
          sameBedAvailable: false,
          eligibleAlternatives,
          message: `Bed ${currentBed.bedCode} has a future reservation. Choose an eligible alternative bed.`,
        };
      }

      if (sameBedAvailable) {
        currentAlloc.endDate = extEnd;
      } else if (altBed) {
        // Check altBed conflict
        const altConflict = state.allocations.find(
          (a) =>
            a.bedId === altBed.id &&
            (a.allocationState === "ACTIVE" || a.allocationState === "RESERVED") &&
            rangesOverlap(a.startDate, a.endDate, extStart, extEnd)
        );
        if (altConflict) {
          throw new Error(`Alternative bed ${altBed.bedCode} is not available for ${extStart} to ${extEnd}`);
        }
        state.allocations.push({
          id: `alloc-${Date.now()}`,
          bookingId: booking.id,
          bedId: altBed.id,
          bedCode: altBed.bedCode,
          guestId: currentAlloc.guestId,
          startDate: extStart,
          endDate: extEnd,
          allocationState: "RESERVED",
          nightlyRate: altBed.baseTariff,
          createdAt: new Date().toISOString(),
        });
        state.transfers.unshift({
          id: `trf-${Date.now()}`,
          bookingId: booking.id,
          bookingCode: booking.bookingCode,
          guestId: currentAlloc.guestId,
          guestName: booking.primaryGuestName,
          fromBedId: currentBed.id,
          fromBedCode: currentBed.bedCode,
          toBedId: altBed.id,
          toBedCode: altBed.bedCode,
          transferDate: extStart,
          reason: "Stay extension continuation bed transfer",
          performedBy: params.actorName || "Neha Kapoor",
        });
      }

      const prevEnd = booking.checkOutDate;
      booking.checkOutDate = extEnd;
      booking.nights += extraNights;
      booking.totalAmount += extraCharge;
      booking.taxAmount += extraTax;
      booking.balanceAmount += extraCharge;

      const ext: StayExtension = {
        id: `ext-${Date.now()}`,
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        guestId: currentAlloc.guestId,
        guestName: booking.primaryGuestName,
        previousEndDate: prevEnd,
        requestedEndDate: extEnd,
        extraNights,
        extraCharge,
        sameBedAvailable,
        assignedBedCode: chosenBed ? chosenBed.bedCode : currentBed.bedCode,
        suggestedAltBedCode: eligibleAlternatives[0],
        status: "APPROVED",
        approvedBy: params.actorName || "Neha Kapoor",
        createdAt: new Date().toISOString(),
      };
      state.extensions.unshift(ext);

      appendAudit(
        params.actorName || "Neha Kapoor",
        "RECEPTION",
        "STAY_EXTENDED",
        "BOOKING",
        booking.bookingCode,
        { prevEnd, extEnd, extraNights, extraCharge, assignedBedCode: ext.assignedBedCode }
      );
      appendNotification(
        "WHATSAPP",
        booking.primaryMobile,
        "EXTENSION_APPROVED",
        `Stay Extended — ${booking.bookingCode}`,
        `Hi ${booking.primaryGuestName}, your stay at Thuyil Inn Koodal has been extended until ${extEnd} (Bed ${ext.assignedBedCode}). Updated balance: ₹${booking.balanceAmount}.`,
        booking.bookingCode
      );
      publishHostelEvent("STAY_EXTENDED", { bookingCode: booking.bookingCode });
      return { status: "APPROVED" as const, extension: ext, eligibleAlternatives };
    }

    return {
      status: "CHECKED" as const,
      sameBedAvailable,
      eligibleAlternatives,
      extraNights,
      extraCharge,
    };
  });
}

export async function approveExtensionRequest(extensionId: string, actorName?: string) {
  const state = getState();
  const ext = state.extensions.find((e) => e.id === extensionId);
  if (!ext) throw new Error("Extension request not found");
  if (ext.status !== "PENDING") return ext;

  const res = await extendStay({
    bookingId: ext.bookingId,
    requestedEndDate: ext.requestedEndDate,
    approveImmediately: true,
    actorName,
  });
  // Mark the pending request approved instead of duplicating
  ext.status = "APPROVED";
  ext.approvedBy = actorName || "Neha Kapoor";
  // Remove duplicate newly pushed extension if extendStay pushed one
  if (res.status === "APPROVED" && state.extensions[0]?.id !== ext.id) {
    state.extensions.shift();
  }
  return ext;
}

export async function performCheckin(params: { bookingId: string; actorName?: string }) {
  const state = getState();
  const booking = state.bookings.find((b) => b.id === params.bookingId);
  if (!booking) throw new Error("Booking not found");

  const reservedAllocs = state.allocations.filter(
    (a) => a.bookingId === booking.id && a.allocationState === "RESERVED"
  );
  if (reservedAllocs.length === 0) {
    throw new Error("No reserved bed allocations found to check in");
  }

  return withBedLocks(
    reservedAllocs.map((a) => a.bedId),
    () => {
      for (const alloc of reservedAllocs) {
        const bed = state.beds.find((b) => b.id === alloc.bedId)!;
        if (bed.operationalState !== "READY") {
          throw new Error(
            `Bed ${bed.bedCode} is ${bed.operationalState}. Complete housekeeping/maintenance before check-in.`
          );
        }
      }

      for (const alloc of reservedAllocs) {
        const bed = state.beds.find((b) => b.id === alloc.bedId)!;
        alloc.allocationState = "ACTIVE";
        const guest = state.guests.find((g) => g.id === alloc.guestId);
        if (guest) {
          guest.verificationStatus = "VERIFIED";
          guest.totalStays += 1;
        }
        state.checkins.unshift({
          id: `chk-${Date.now()}-${bed.bedCode}`,
          bookingId: booking.id,
          bookingCode: booking.bookingCode,
          guestId: alloc.guestId,
          bedCode: bed.bedCode,
          cabinCode: bed.cabinCode,
          actualCheckin: new Date().toISOString(),
          actualCheckout: null,
          checkinMethod: booking.selfCheckinStatus === "SUBMITTED" ? "SELF_PORTAL" : "RECEPTION",
          digitalSignature: booking.digitalSignature || booking.primaryGuestName,
          rulesAccepted: true,
          verifiedByStaff: params.actorName || "Neha Kapoor",
        });
      }

      booking.status = "Checked-in";
      booking.selfCheckinStatus = "APPROVED";

      appendAudit(
        params.actorName || "Neha Kapoor",
        "RECEPTION",
        "GUEST_CHECKED_IN",
        "BOOKING",
        booking.bookingCode,
        { beds: reservedAllocs.map((a) => a.bedCode) }
      );
      publishHostelEvent("CHECKIN_COMPLETED", { bookingCode: booking.bookingCode });
      return booking;
    }
  );
}

export async function performCheckout(params: {
  bookingId: string;
  settleBalanceMode?: PaymentMode;
  extraDamageOrFee?: number;
  actorName?: string;
}) {
  const state = getState();
  const booking = state.bookings.find((b) => b.id === params.bookingId);
  if (!booking) throw new Error("Booking not found");

  const activeAllocs = state.allocations.filter(
    (a) => a.bookingId === booking.id && a.allocationState === "ACTIVE"
  );
  if (activeAllocs.length === 0) {
    throw new Error("No active checked-in beds found for this booking");
  }

  return withBedLocks(
    activeAllocs.map((a) => a.bedId),
    () => {
      const extraFee = params.extraDamageOrFee ?? 0;
      if (extraFee > 0) {
        booking.totalAmount += extraFee;
        booking.balanceAmount += extraFee;
      }

      if (booking.balanceAmount > 0) {
        const payAmount = booking.balanceAmount;
        const mode: PaymentMode = params.settleBalanceMode || "UPI";
        const paymentId = `pay-${Date.now()}`;
        state.payments.unshift({
          id: paymentId,
          bookingId: booking.id,
          bookingCode: booking.bookingCode,
          paymentType: "BALANCE",
          paymentMode: mode,
          collectionBucket: mode === "OTA Prepaid" ? "OTA_SETTLEMENT" : "PROPERTY_COLLECTION",
          amount: payAmount,
          referenceNumber: `SETTLE-${Date.now().toString().slice(-6)}`,
          receivedBy: params.actorName || "Neha Kapoor",
          status: "CAPTURED",
          paidAt: new Date().toISOString(),
        });

        state.receipts.unshift({
          id: `rcpt-${Date.now()}`,
          receiptNumber: `PAY-2026-${nextSeq("PAY", 4)}`,
          receiptKind: "PAYMENT",
          bookingId: booking.id,
          bookingCode: booking.bookingCode,
          paymentId,
          guestName: booking.primaryGuestName,
          amount: payAmount,
          paymentMode: mode,
          status: "ISSUED",
          issuedAt: new Date().toISOString(),
        });

        booking.paidAmount += payAmount;
        booking.balanceAmount = 0;
      }

      // Generate immutable GST Tax Invoice
      const subTotal = Math.round(booking.totalAmount / 1.12);
      const totalGst = booking.totalAmount - subTotal;
      const cgst = Math.floor(totalGst / 2);
      const sgst = totalGst - cgst;
      const guest = state.guests.find((g) => g.id === booking.primaryGuestId);
      const invoiceNumber = `INV-2026-${nextSeq("INV", 4)}`;

      const invoice: InvoiceMaster = {
        id: `inv-${Date.now()}`,
        invoiceNumber,
        invoiceType: "TAX_INVOICE",
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        guestName: booking.primaryGuestName,
        guestAddress: guest ? `${guest.addressLine}, ${guest.city}, ${guest.state} - ${guest.pinCode}` : undefined,
        subTotal,
        cgstAmount: cgst,
        sgstAmount: sgst,
        igstAmount: 0,
        grandTotal: booking.totalAmount,
        isImmutable: true,
        status: "ISSUED",
        items: activeAllocs.map((alloc) => ({
          id: `inv-item-${alloc.id}`,
          description: `Dormitory Bunk (${alloc.bedCode}) — ${booking.nights} Nights @ ₹${alloc.nightlyRate}/night`,
          hsnSacCode: "996311",
          quantity: booking.nights,
          unitPrice: alloc.nightlyRate,
          taxRate: 12,
          lineTotal: alloc.nightlyRate * booking.nights,
        })),
        issuedAt: new Date().toISOString(),
      };
      state.invoices.unshift(invoice);

      const nowIso = new Date().toISOString();
      for (const alloc of activeAllocs) {
        alloc.allocationState = "RELEASED";
        const bed = state.beds.find((b) => b.id === alloc.bedId)!;
        // Lock bed from re-booking until cleaned & inspected
        bed.operationalState = "CLEANING_PENDING";

        state.housekeepingTasks.unshift({
          id: `hk-${Date.now()}-${bed.bedCode}`,
          bedId: bed.id,
          bedCode: bed.bedCode,
          cabinCode: bed.cabinCode,
          taskType: "CHECKOUT_TURNOVER",
          status: "CLEANING_PENDING",
          assignedTo: "Ramesh Thapa",
          checklist: {
            linenChanged: false,
            mattressSanitized: false,
            lockerCleaned: false,
            lampAndSocketChecked: false,
          },
          notes: `Auto-created on checkout of ${booking.bookingCode}`,
          createdAt: nowIso,
        });

        const chk = state.checkins.find(
          (c) => c.bookingId === booking.id && c.bedCode === bed.bedCode && !c.actualCheckout
        );
        if (chk) {
          chk.actualCheckout = nowIso;
          chk.checkoutByStaff = params.actorName || "Neha Kapoor";
        }
      }

      booking.status = "Checked-out";

      appendAudit(
        params.actorName || "Neha Kapoor",
        "RECEPTION",
        "CHECKOUT_COMPLETED",
        "BOOKING",
        booking.bookingCode,
        { invoiceNumber, bedsReleased: activeAllocs.map((a) => a.bedCode) }
      );
      appendNotification(
        "EMAIL",
        booking.primaryEmail || booking.primaryMobile,
        "TAX_INVOICE_ISSUED",
        `Tax Invoice ${invoiceNumber} — Thuyil Inn Koodal`,
        `Thank you for staying with us! Your GST invoice ${invoiceNumber} (₹${invoice.grandTotal}) has been issued.`,
        booking.bookingCode
      );
      publishHostelEvent("CHECKOUT_COMPLETED", { bookingCode: booking.bookingCode, invoiceNumber });
      return { booking, invoice };
    }
  );
}

export function submitSelfCheckin(params: {
  bookingCodeOrRef: string;
  fullName: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  mobile: string;
  email?: string;
  addressLine: string;
  city: string;
  district: string;
  stateName: string;
  pinCode: string;
  emergencyName?: string;
  emergencyPhone?: string;
  idType: IdType;
  idNumber: string;
  documentFileName?: string;
  digitalSignature: string;
  rulesAccepted: boolean;
}) {
  const state = getState();
  const booking = state.bookings.find(
    (b) =>
      b.bookingCode.toLowerCase() === params.bookingCodeOrRef.toLowerCase() ||
      (b.otaReference && b.otaReference.toLowerCase() === params.bookingCodeOrRef.toLowerCase()) ||
      b.selfCheckinToken.toLowerCase() === params.bookingCodeOrRef.toLowerCase()
  );
  if (!booking) throw new Error("Booking ID or OTA reference not found");

  const guest = state.guests.find((g) => g.id === booking.primaryGuestId);
  const cleanFullName = sanitizeText(params.fullName, 120);
  const cleanMobile = sanitizePhone(params.mobile);
  const cleanId = sanitizeGovIdNumber(params.idNumber);
  if (!cleanFullName || !cleanMobile || !cleanId) {
    throw new Error("Full name, mobile number, and government ID number are required.");
  }

  if (guest) {
    guest.fullName = cleanFullName;
    guest.gender = params.gender;
    guest.mobile = cleanMobile;
    guest.email = sanitizeEmail(params.email) || guest.email;
    guest.addressLine = sanitizeText(params.addressLine, 200) || guest.addressLine;
    guest.city = sanitizeText(params.city, 80) || guest.city;
    guest.district = sanitizeText(params.district, 80) || guest.district;
    guest.state = sanitizeText(params.stateName, 80) || guest.state;
    guest.pinCode = sanitizePinCode(params.pinCode) || guest.pinCode;
    guest.emergencyName = sanitizeText(params.emergencyName, 120) || undefined;
    guest.emergencyPhone = sanitizePhone(params.emergencyPhone) || undefined;
    guest.idType = params.idType;
    guest.idNumberEncrypted = encryptGovId(cleanId);
    guest.idNumberMasked = maskGovId(params.idType, cleanId);
    guest.documentFileName = sanitizeText(params.documentFileName, 120) || "portal_gov_id_upload.jpg";
    guest.verificationStatus = "PENDING";
  }

  booking.primaryGuestName = cleanFullName;
  booking.selfCheckinStatus = "SUBMITTED";
  booking.digitalSignature = sanitizeText(params.digitalSignature, 120);
  booking.rulesAccepted = params.rulesAccepted;

  appendNotification(
    "IN_APP",
    "Reception Desk",
    "PORTAL_SUBMISSION_ALERT",
    `Self Check-in Submitted: ${params.fullName}`,
    `${params.fullName} (${booking.bookingCode}) completed self-check-in & uploaded ${params.idType}. Ready for physical ID verification.`,
    booking.bookingCode
  );
  appendAudit(
    params.fullName,
    "RECEPTION",
    "SELF_CHECKIN_SUBMITTED",
    "BOOKING",
    booking.bookingCode,
    { idType: params.idType }
  );
  publishHostelEvent("SELF_CHECKIN_SUBMITTED", { bookingCode: booking.bookingCode });
  return booking;
}

export function recordPayment(params: {
  bookingId: string;
  amount: number;
  paymentType: PaymentTransaction["paymentType"];
  paymentMode: PaymentMode;
  referenceNumber?: string;
  actorName?: string;
}) {
  const state = getState();
  const booking = state.bookings.find((b) => b.id === params.bookingId);
  if (!booking) throw new Error("Booking not found");
  if (params.amount <= 0) throw new Error("Amount must be greater than zero");

  const paymentId = `pay-${Date.now()}`;
  const payment: PaymentTransaction = {
    id: paymentId,
    bookingId: booking.id,
    bookingCode: booking.bookingCode,
    paymentType: params.paymentType,
    paymentMode: params.paymentMode,
    collectionBucket:
      params.paymentMode === "OTA Prepaid" ? "OTA_SETTLEMENT" : "PROPERTY_COLLECTION",
    amount: params.amount,
    referenceNumber: params.referenceNumber,
    receivedBy: params.actorName || "Neha Kapoor",
    status: "CAPTURED",
    paidAt: new Date().toISOString(),
  };
  state.payments.unshift(payment);

  booking.paidAmount += params.amount;
  booking.balanceAmount = Math.max(0, booking.totalAmount - booking.paidAmount);
  if (booking.status === "Confirmed" && booking.balanceAmount > 0) {
    booking.status = "Partially Paid";
  }

  const kind = params.paymentType === "ADVANCE" ? "ADVANCE" : "PAYMENT";
  const prefix = kind === "ADVANCE" ? "ADV" : "PAY";
  const receipt: ReceiptMaster = {
    id: `rcpt-${Date.now()}`,
    receiptNumber: `${prefix}-2026-${nextSeq(prefix, 4)}`,
    receiptKind: kind,
    bookingId: booking.id,
    bookingCode: booking.bookingCode,
    paymentId,
    guestName: booking.primaryGuestName,
    amount: params.amount,
    paymentMode: params.paymentMode,
    status: "ISSUED",
    issuedAt: new Date().toISOString(),
  };
  state.receipts.unshift(receipt);

  appendAudit(
    params.actorName || "Neha Kapoor",
    "RECEPTION",
    "PAYMENT_RECORDED",
    "RECEIPT",
    receipt.receiptNumber,
    { bookingCode: booking.bookingCode, amount: params.amount, mode: params.paymentMode }
  );
  publishHostelEvent("PAYMENT_RECORDED", { receiptNumber: receipt.receiptNumber });
  return { payment, receipt };
}

export function voidReceipt(receiptId: string, reason: string, actorName?: string) {
  const state = getState();
  const receipt = state.receipts.find((r) => r.id === receiptId);
  if (!receipt) throw new Error("Receipt not found");
  receipt.status = "VOIDED";
  receipt.voidReason = reason;
  const payment = state.payments.find((p) => p.id === receipt.paymentId);
  if (payment) payment.status = "VOIDED";
  appendAudit(actorName || "Arjun Rawat", "OWNER_ADMIN", "RECEIPT_VOIDED", "RECEIPT", receipt.receiptNumber, {
    reason,
  });
  publishHostelEvent("RECEIPT_VOIDED", { receiptNumber: receipt.receiptNumber });
  return receipt;
}

export function issueCreditNoteAndRefund(params: {
  invoiceId: string;
  amount: number;
  reason: string;
  refundMode: string;
  actorName?: string;
}) {
  const state = getState();
  const invoice = state.invoices.find((i) => i.id === params.invoiceId);
  if (!invoice) throw new Error("Invoice not found");

  const cn: CreditNote = {
    id: `cn-${Date.now()}`,
    creditNoteNumber: `CN-2026-${nextSeq("CN", 4)}`,
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    reason: params.reason,
    amount: params.amount,
    gstAdjustment: Math.round(params.amount * 0.12),
    issuedBy: params.actorName || "Arjun Rawat",
    issuedAt: new Date().toISOString(),
  };
  state.creditNotes.unshift(cn);
  invoice.status = "CREDITED";

  const refund: RefundRecord = {
    id: `ref-${Date.now()}`,
    refundNumber: `REF-2026-${nextSeq("REF", 4)}`,
    bookingId: invoice.bookingId,
    bookingCode: invoice.bookingCode,
    creditNoteId: cn.id,
    amount: params.amount,
    refundMode: params.refundMode,
    reason: `Credit Note ${cn.creditNoteNumber}: ${params.reason}`,
    approvedBy: params.actorName || "Arjun Rawat",
    refundedAt: new Date().toISOString(),
  };
  state.refunds.unshift(refund);

  appendAudit(
    params.actorName || "Arjun Rawat",
    "OWNER_ADMIN",
    "CREDIT_NOTE_ISSUED",
    "INVOICE",
    invoice.invoiceNumber,
    { creditNoteNumber: cn.creditNoteNumber, refundNumber: refund.refundNumber, amount: params.amount }
  );
  publishHostelEvent("CREDIT_NOTE_ISSUED", { creditNoteNumber: cn.creditNoteNumber });
  return { creditNote: cn, refund };
}

export async function advanceHousekeepingTask(params: {
  taskId: string;
  nextStatus: HousekeepingTask["status"];
  actorName?: string;
}) {
  const state = getState();
  const task = state.housekeepingTasks.find((t) => t.id === params.taskId);
  if (!task) throw new Error("Housekeeping task not found");

  return withBedLocks([task.bedId], () => {
    const bed = state.beds.find((b) => b.id === task.bedId)!;
    task.status = params.nextStatus;
    if (params.nextStatus === "CLEANING_IN_PROGRESS") {
      bed.operationalState = "CLEANING_IN_PROGRESS";
      task.checklist.linenChanged = true;
      task.checklist.mattressSanitized = true;
    } else if (params.nextStatus === "INSPECTION_PENDING") {
      bed.operationalState = "INSPECTION_PENDING";
      task.checklist = {
        linenChanged: true,
        mattressSanitized: true,
        lockerCleaned: true,
        lampAndSocketChecked: true,
      };
    } else if (params.nextStatus === "CLEAN_READY") {
      bed.operationalState = "READY";
      task.inspectedBy = params.actorName || "Neha Kapoor";
      task.completedAt = new Date().toISOString();
    }

    appendAudit(
      params.actorName || "Ramesh Thapa",
      "HOUSEKEEPING",
      "HOUSEKEEPING_UPDATED",
      "BED",
      bed.bedCode,
      { status: params.nextStatus }
    );
    publishHostelEvent("HOUSEKEEPING_UPDATED", { bedCode: bed.bedCode, status: params.nextStatus });
    return task;
  });
}

export async function createMaintenanceTicket(params: {
  bedCode: string;
  category: MaintenanceRecord["category"];
  severity: MaintenanceRecord["severity"];
  description: string;
  blocksBed?: boolean;
  actorName?: string;
}) {
  const state = getState();
  const bed = state.beds.find((b) => b.bedCode === params.bedCode);
  if (!bed) throw new Error(`Bed ${params.bedCode} not found`);

  return withBedLocks([bed.id], () => {
    const blocks = params.blocksBed !== false;
    const record: MaintenanceRecord = {
      id: `maint-${Date.now()}`,
      ticketCode: `MNT-2026-${nextSeq("MNT", 3)}`,
      bedId: bed.id,
      bedCode: bed.bedCode,
      category: params.category,
      severity: params.severity,
      description: params.description,
      blocksBed: blocks,
      status: "OPEN",
      reportedBy: params.actorName || "Neha Kapoor",
      createdAt: new Date().toISOString(),
    };
    state.maintenanceRecords.unshift(record);
    if (blocks) {
      bed.operationalState = "MAINTENANCE_BLOCKED";
    }

    appendAudit(
      params.actorName || "Neha Kapoor",
      "RECEPTION",
      "MAINTENANCE_BLOCKED",
      "BED",
      bed.bedCode,
      { ticketCode: record.ticketCode, category: params.category }
    );
    publishHostelEvent("MAINTENANCE_UPDATED", { bedCode: bed.bedCode, ticketCode: record.ticketCode });
    return record;
  });
}

export async function resolveMaintenanceTicket(ticketId: string, actorName?: string) {
  const state = getState();
  const record = state.maintenanceRecords.find((m) => m.id === ticketId);
  if (!record) throw new Error("Maintenance ticket not found");

  return withBedLocks([record.bedId], () => {
    record.status = "RESOLVED";
    record.resolvedBy = actorName || "Arjun Rawat";
    record.resolvedAt = new Date().toISOString();

    const bed = state.beds.find((b) => b.id === record.bedId)!;
    const otherOpenBlock = state.maintenanceRecords.some(
      (m) => m.id !== record.id && m.bedId === bed.id && m.status !== "RESOLVED" && m.blocksBed
    );
    if (!otherOpenBlock) {
      bed.operationalState = "READY";
    }

    appendAudit(
      actorName || "Arjun Rawat",
      "OWNER_ADMIN",
      "MAINTENANCE_RESOLVED",
      "BED",
      bed.bedCode,
      { ticketCode: record.ticketCode }
    );
    publishHostelEvent("MAINTENANCE_UPDATED", { bedCode: bed.bedCode, resolved: true });
    return record;
  });
}

export function queryPoliceOverlapEntries(startDate: string, endDate: string): PoliceReportEntry[] {
  const state = getState();
  // Exact Date-Overlap Query Logic:
  // actual_checkin < (End_Date + 1 day) AND (actual_checkout > Start_Date OR actual_checkout IS NULL)
  const endPlusOne = `${addDays(endDate, 1)}T00:00:00.000Z`;
  const startBoundary = `${startDate}T00:00:00.000Z`;

  const matched = state.checkins.filter(
    (chk) =>
      chk.actualCheckin < endPlusOne &&
      (chk.actualCheckout === null || chk.actualCheckout > startBoundary)
  );

  return matched.map((chk, idx) => {
    const guest = state.guests.find((g) => g.id === chk.guestId)!;
    return {
      id: `pol-ent-${Date.now()}-${idx + 1}`,
      guestId: guest.id,
      serialNumber: idx + 1,
      guestFullName: guest.fullName,
      idType: guest.idType,
      idNumberMasked: guest.idNumberMasked,
      fullAddress: `${guest.addressLine}, ${guest.city}`,
      state: guest.state,
      district: guest.district,
      pinCode: guest.pinCode,
      mobile: guest.mobile,
      cabinBedLabel: `${chk.cabinCode} / ${chk.bedCode}`,
      actualCheckin: chk.actualCheckin,
      actualCheckout: chk.actualCheckout,
    };
  });
}

export function generatePoliceReportVersion(params: {
  rangeType: PoliceReport["rangeType"];
  startDate: string;
  endDate: string;
  parentReportId?: string;
  actorName?: string;
}) {
  const state = getState();
  const entries = queryPoliceOverlapEntries(params.startDate, params.endDate);
  const parent = params.parentReportId
    ? state.policeReports.find((r) => r.id === params.parentReportId)
    : undefined;

  const versionNumber = parent ? parent.versionNumber + 1 : 1;
  const reportCode = parent
    ? `${parent.reportCode.split("-v")[0]}-v${versionNumber}`
    : `POL-2026-${nextSeq("POL", 4)}`;

  const report: PoliceReport = {
    id: `pol-rep-${Date.now()}`,
    reportCode,
    rangeType: params.rangeType,
    startDate: params.startDate,
    endDate: params.endDate,
    versionNumber,
    parentReportId: parent?.id,
    status: parent ? "CORRECTED" : "GENERATED",
    totalGuests: entries.length,
    generatedBy: params.actorName || "Arjun Rawat",
    createdAt: new Date().toISOString(),
    entries,
  };
  state.policeReports.unshift(report);

  appendAudit(
    params.actorName || "Arjun Rawat",
    "OWNER_ADMIN",
    "POLICE_REPORT_GENERATED",
    "POLICE_REPORT",
    report.reportCode,
    { startDate: params.startDate, endDate: params.endDate, totalGuests: entries.length, versionNumber }
  );
  publishHostelEvent("POLICE_REPORT_GENERATED", { reportCode: report.reportCode });
  return report;
}

export function updatePoliceReportStatus(
  reportId: string,
  status: PoliceReport["status"],
  actorName?: string
) {
  const state = getState();
  const report = state.policeReports.find((r) => r.id === reportId);
  if (!report) throw new Error("Police report not found");
  report.status = status;
  if (status === "SUBMITTED") {
    report.submittedAt = new Date().toISOString();
  }
  appendAudit(
    actorName || "Arjun Rawat",
    "OWNER_ADMIN",
    `POLICE_REPORT_${status}`,
    "POLICE_REPORT",
    report.reportCode,
    { versionNumber: report.versionNumber }
  );
  publishHostelEvent("POLICE_REPORT_UPDATED", { reportCode: report.reportCode, status });
  return report;
}

export function decryptGuestIdWithAudit(guestId: string, actorName: string, actorRole: StaffRole) {
  const state = getState();
  if (actorRole === "HOUSEKEEPING") {
    throw new Error("RBAC Forbidden: Housekeeping cannot decrypt guest government IDs.");
  }
  const guest = state.guests.find((g) => g.id === guestId);
  if (!guest) throw new Error("Guest not found");

  const plainId = decryptGovId(guest.idNumberEncrypted);
  appendAudit(actorName, actorRole, "GOV_ID_DECRYPTED", "GUEST", guest.permanentGuestCode, {
    idType: guest.idType,
  });
  return { guestId: guest.id, idType: guest.idType, decryptedId: plainId };
}

export function addExpenseRecord(params: {
  category: string;
  description: string;
  amount: number;
  paymentMode: ExpenseRecord["paymentMode"];
  actorName?: string;
}) {
  const state = getState();
  const expense: ExpenseRecord = {
    id: `exp-${Date.now()}`,
    expenseCode: `EXP-2026-${nextSeq("EXP", 3)}`,
    category: params.category,
    description: params.description,
    amount: params.amount,
    paymentMode: params.paymentMode,
    recordedBy: params.actorName || "Neha Kapoor",
    expenseDate: new Date().toISOString(),
  };
  state.expenses.unshift(expense);
  recalculateReconciliation(state);
  appendAudit(params.actorName || "Neha Kapoor", "RECEPTION", "EXPENSE_LOGGED", "EXPENSE", expense.expenseCode, {
    amount: params.amount,
    category: params.category,
  });
  publishHostelEvent("EXPENSE_LOGGED", { expenseCode: expense.expenseCode });
  return expense;
}

export function toggleRolePermission(
  roleName: StaffRole,
  moduleKey: string,
  field: "canView" | "canCreate" | "canEdit" | "canApprove" | "canDecryptId"
) {
  const state = getState();
  const perm = state.permissions.find(
    (p) => p.roleName === roleName && p.moduleKey === moduleKey
  );
  if (!perm) throw new Error("Permission entry not found");
  perm[field] = !perm[field];
  appendAudit(process.env.STAFF_ADMIN_NAME || "Logesh G", "OWNER_ADMIN", "RBAC_UPDATED", "PERMISSION", `${roleName}:${moduleKey}`, {
    field,
    value: perm[field],
  });
  publishHostelEvent("RBAC_UPDATED", { roleName, moduleKey });
  return perm;
}

export function generateOneTimeQrPass(params: {
  bookingId: string;
  purpose: "CHECKIN" | "CHECKOUT";
  actorName?: string;
}): QrPassToken {
  const state = getState();
  const booking = state.bookings.find((b) => b.id === params.bookingId);
  if (!booking) throw new Error("Booking not found");
  const guest = state.guests.find((g) => g.id === booking.primaryGuestId);
  if (!guest) throw new Error("Guest record not found");

  const relevantAllocs = state.allocations.filter(
    (a) =>
      a.bookingId === booking.id &&
      (params.purpose === "CHECKIN"
        ? a.allocationState === "RESERVED" || a.allocationState === "ACTIVE"
        : a.allocationState === "ACTIVE")
  );
  const bedCodes =
    relevantAllocs.length > 0
      ? relevantAllocs.map((a) => a.bedCode)
      : state.allocations
          .filter((a) => a.bookingId === booking.id && a.allocationState !== "CANCELLED")
          .map((a) => a.bedCode);

  if (params.purpose === "CHECKIN" && !relevantAllocs.some((a) => a.allocationState === "RESERVED")) {
    throw new Error(`Booking ${booking.bookingCode} has no pending reserved bed to check in.`);
  }
  if (params.purpose === "CHECKOUT" && !relevantAllocs.some((a) => a.allocationState === "ACTIVE")) {
    throw new Error(`Booking ${booking.bookingCode} is not currently checked in for check-out.`);
  }

  // Unique cryptographic 48-char hex token per customer & action
  const token = crypto.randomBytes(24).toString("hex");
  const qrPass: QrPassToken = {
    id: `qr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    token,
    purpose: params.purpose,
    bookingId: booking.id,
    bookingCode: booking.bookingCode,
    guestId: guest.id,
    guestName: guest.fullName,
    guestMobile: guest.mobile,
    guestGender: guest.gender,
    idType: guest.idType,
    idNumberMasked: guest.idNumberMasked,
    bedCodes,
    registeredDate: booking.createdAt.slice(0, 10),
    checkInDate: booking.checkInDate,
    checkOutDate: booking.checkOutDate,
    totalAmount: booking.totalAmount,
    balanceAmount: booking.balanceAmount,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
  };

  state.qrPasses.unshift(qrPass);
  appendAudit(
    params.actorName || "Neha Kapoor",
    "RECEPTION",
    `QR_${params.purpose}_GENERATED`,
    "QR_PASS",
    booking.bookingCode,
    { tokenPrefix: token.slice(0, 10), bedCodes }
  );
  publishHostelEvent("QR_PASS_GENERATED", { bookingCode: booking.bookingCode, purpose: params.purpose });
  return qrPass;
}

export function getQrPassByToken(token: string) {
  const state = getState();
  const pass = state.qrPasses.find((q) => q.token === token);
  if (!pass) return null;
  return { pass, hostel: state.hostel };
}

export async function confirmQrPassAction(params: {
  token: string;
  settleBalanceMode?: PaymentMode;
}) {
  const state = getState();
  const pass = state.qrPasses.find((q) => q.token === params.token);
  if (!pass) {
    throw new Error("QR verification pass not found or invalid.");
  }
  if (pass.status === "VERIFIED_USED") {
    throw new Error(
      `This one-time QR link was already verified and consumed on ${new Date(
        pass.usedAt || pass.createdAt
      ).toLocaleString("en-IN")}. It cannot be used again.`
    );
  }

  let outcome: unknown;
  if (pass.purpose === "CHECKIN") {
    outcome = await performCheckin({
      bookingId: pass.bookingId,
      actorName: `${pass.guestName} (One-Time QR)`,
    });
  } else {
    outcome = await performCheckout({
      bookingId: pass.bookingId,
      settleBalanceMode: params.settleBalanceMode || "UPI",
      actorName: `${pass.guestName} (One-Time QR)`,
    });
  }

  // Mark one-time pass permanently consumed
  pass.status = "VERIFIED_USED";
  pass.usedAt = new Date().toISOString();
  pass.balanceAmount =
    state.bookings.find((b) => b.id === pass.bookingId)?.balanceAmount ?? pass.balanceAmount;

  appendAudit(
    pass.guestName,
    "RECEPTION",
    `QR_${pass.purpose}_VERIFIED`,
    "QR_PASS",
    pass.bookingCode,
    { tokenPrefix: pass.token.slice(0, 10), usedAt: pass.usedAt }
  );
  publishHostelEvent("QR_PASS_CONSUMED", {
    bookingCode: pass.bookingCode,
    purpose: pass.purpose,
    token: pass.token,
  });

  return { pass, outcome, hostel: state.hostel };
}

const globalForPasscodes = globalThis as unknown as {
  __hostelStaffPasscodes?: Map<string, string>;
};

function getPasscodeMap(): Map<string, string> {
  if (!globalForPasscodes.__hostelStaffPasscodes) {
    const map = new Map<string, string>();
    const state = getState();
    for (const u of state.staffUsers) {
      const initialCode =
        u.roleName === "OWNER_ADMIN"
          ? process.env.STAFF_ADMIN_PASSCODE || INITIAL_STAFF_PASSCODE
          : INITIAL_STAFF_PASSCODE;
      map.set(u.id, hashPasscode(initialCode));
    }
    globalForPasscodes.__hostelStaffPasscodes = map;
  }
  return globalForPasscodes.__hostelStaffPasscodes;
}

export function authenticateStaffCredentials(email: string, passcode: string) {
  const state = getState();
  const cleanEmail = email.trim().toLowerCase();
  const user = state.staffUsers.find((u) => u.email.toLowerCase() === cleanEmail);
  if (!user || !user.isActive) return null;
  const passcodes = getPasscodeMap();
  const expectedHash =
    passcodes.get(user.id) ??
    hashPasscode(
      user.roleName === "OWNER_ADMIN"
        ? process.env.STAFF_ADMIN_PASSCODE || INITIAL_STAFF_PASSCODE
        : INITIAL_STAFF_PASSCODE
    );
  if (!verifyPasscodeConstantTime(passcode.trim(), expectedHash)) return null;
  user.lastLoginAt = new Date().toISOString();
  return user;
}

export function verifyAdminCredentials(adminEmail: string, adminPasscode: string) {
  const user = authenticateStaffCredentials(adminEmail, adminPasscode);
  if (!user || user.roleName !== "OWNER_ADMIN") {
    throw new Error("Invalid Admin email or Admin passcode.");
  }
  return user;
}

export function updateStaffUserAccount(params: {
  adminEmail: string;
  adminPasscode: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  roleName: StaffRole;
  isActive: boolean;
  newPasscode?: string;
}) {
  const admin = verifyAdminCredentials(params.adminEmail, params.adminPasscode);
  const state = getState();
  const user = state.staffUsers.find((u) => u.id === params.userId);
  if (!user) throw new Error("Staff user not found");

  const cleanEmail = sanitizeEmail(params.email);
  if (!cleanEmail) throw new Error("Valid staff email is required");

  const dup = state.staffUsers.find(
    (u) => u.id !== user.id && u.email.toLowerCase() === cleanEmail
  );
  if (dup) throw new Error("Another staff user already uses that email");

  user.fullName = sanitizeText(params.fullName, 120) || user.fullName;
  user.email = cleanEmail;
  user.phone = sanitizePhone(params.phone) || user.phone;
  user.roleName = params.roleName;
  user.isActive = params.isActive;

  if (params.newPasscode && params.newPasscode.trim().length >= 4) {
    getPasscodeMap().set(user.id, hashPasscode(params.newPasscode.trim()));
  }

  appendAudit(admin.fullName, "OWNER_ADMIN", "STAFF_USER_UPDATED", "STAFF", user.staffCode, {
    email: user.email,
    roleName: user.roleName,
    isActive: user.isActive,
    passcodeChanged: Boolean(params.newPasscode && params.newPasscode.trim().length >= 4),
  });
  publishHostelEvent("STAFF_UPDATED", { staffCode: user.staffCode });
  return user;
}

export function createStaffUserAccount(params: {
  adminEmail: string;
  adminPasscode: string;
  fullName: string;
  email: string;
  phone: string;
  roleName: StaffRole;
  passcode: string;
}) {
  const admin = verifyAdminCredentials(params.adminEmail, params.adminPasscode);
  const state = getState();
  const cleanEmail = sanitizeEmail(params.email);
  if (!cleanEmail) throw new Error("Valid staff email is required");
  if (state.staffUsers.some((u) => u.email.toLowerCase() === cleanEmail)) {
    throw new Error("A staff user with this email already exists");
  }
  if (!params.passcode || params.passcode.trim().length < 4) {
    throw new Error("Passcode must be at least 4 characters");
  }

  const nextNum = state.staffUsers.length + 1;
  const newUser = {
    id: `staff-${Date.now()}`,
    staffCode: `STF-${String(nextNum).padStart(3, "0")}`,
    fullName: sanitizeText(params.fullName, 120),
    email: cleanEmail,
    phone: sanitizePhone(params.phone) || "+91 98421 00000",
    roleName: params.roleName,
    isActive: true,
  };
  state.staffUsers.push(newUser);
  getPasscodeMap().set(newUser.id, hashPasscode(params.passcode.trim()));

  appendAudit(admin.fullName, "OWNER_ADMIN", "STAFF_USER_CREATED", "STAFF", newUser.staffCode, {
    email: newUser.email,
    roleName: newUser.roleName,
  });
  publishHostelEvent("STAFF_CREATED", { staffCode: newUser.staffCode });
  return newUser;
}
