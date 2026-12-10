export type BedVisualStatus =
  | "AVAILABLE"
  | "RESERVED"
  | "OCCUPIED_MALE"
  | "OCCUPIED_FEMALE"
  | "CLEANING_PENDING"
  | "CLEANING_IN_PROGRESS"
  | "INSPECTION_PENDING"
  | "MAINTENANCE_BLOCKED";

export type BedOperationalState =
  | "READY"
  | "CLEANING_PENDING"
  | "CLEANING_IN_PROGRESS"
  | "INSPECTION_PENDING"
  | "MAINTENANCE_BLOCKED";

export type BookingSource =
  | "MakeMyTrip"
  | "Goibibo"
  | "Google/Direct"
  | "Website"
  | "WhatsApp"
  | "Phone"
  | "Walk-in"
  | "Repeat";

export type BookingStatus =
  | "Enquiry"
  | "Pending Confirmation"
  | "Confirmed"
  | "Partially Paid"
  | "Checked-in"
  | "Checked-out"
  | "Cancelled"
  | "No-show";

export type PaymentMode =
  | "Cash"
  | "UPI"
  | "Bank Transfer"
  | "Payment Gateway"
  | "OTA Prepaid"
  | "OTA Pay-at-Property";

export type StaffRole = "OWNER_ADMIN" | "RECEPTION" | "HOUSEKEEPING";

export interface StaffSession {
  staffId: string;
  staffCode: string;
  fullName: string;
  email: string;
  roleName: StaffRole;
  exp: number;
}

export type IdType = "AADHAAR" | "PASSPORT" | "VOTER_ID" | "DRIVING_LICENSE";

export interface HostelMaster {
  id: string;
  code: string;
  name: string;
  legalName: string;
  gstin: string;
  pan: string;
  address: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  phone: string;
  email: string;
  policeStationName: string;
  policeJurisdiction: string;
  checkInTime: string;
  checkOutTime: string;
}

export interface CabinMaster {
  id: string;
  hostelId: string;
  code: "C1" | "C2";
  name: string;
  floorNumber: number;
  genderRule: "MIXED" | "MALE" | "FEMALE";
  capacity: number;
  positionX: number;
  positionZ: number;
}

export interface BedMaster {
  id: string;
  cabinId: string;
  cabinCode: "C1" | "C2";
  bedCode: string; // e.g., C1-U1
  bunkNumber: number; // 1..4
  level: "UPPER" | "LOWER";
  baseTariff: number;
  operationalState: BedOperationalState;
  posX: number;
  posY: number;
  posZ: number;
}

export interface GuestMaster {
  id: string;
  permanentGuestCode: string;
  fullName: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  dateOfBirth?: string;
  nationality: string;
  mobile: string;
  email?: string;
  addressLine: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  emergencyName?: string;
  emergencyPhone?: string;
  idType: IdType;
  idNumberEncrypted: string;
  idNumberMasked: string;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  verifiedByStaffId?: string;
  totalStays: number;
  documentFileName?: string;
  createdAt: string;
}

export interface BookingMaster {
  id: string;
  bookingCode: string; // HOST-YYMMDD-001
  source: BookingSource;
  otaReference?: string;
  status: BookingStatus;
  primaryGuestId: string;
  primaryGuestName: string;
  primaryMobile: string;
  primaryEmail?: string;
  checkInDate: string; // YYYY-MM-DD
  checkOutDate: string; // YYYY-MM-DD
  nights: number;
  bedCount: number;
  totalAmount: number;
  taxAmount: number;
  paidAmount: number;
  balanceAmount: number;
  otaCollectionMode: "OTA_PREPAID" | "PAY_AT_PROPERTY";
  selfCheckinToken: string;
  selfCheckinStatus: "NOT_STARTED" | "SUBMITTED" | "APPROVED" | "REJECTED";
  digitalSignature?: string;
  rulesAccepted?: boolean;
  notes?: string;
  createdAt: string;
}

export interface BedAllocation {
  id: string;
  bookingId: string;
  bedId: string;
  bedCode: string;
  guestId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  allocationState: "RESERVED" | "ACTIVE" | "TRANSFERRED" | "RELEASED" | "CANCELLED";
  nightlyRate: number;
  createdAt: string;
}

export interface StayExtension {
  id: string;
  bookingId: string;
  bookingCode: string;
  guestId: string;
  guestName: string;
  previousEndDate: string;
  requestedEndDate: string;
  extraNights: number;
  extraCharge: number;
  sameBedAvailable: boolean;
  assignedBedCode: string;
  suggestedAltBedCode?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  approvedBy?: string;
  createdAt: string;
}

export interface BedTransfer {
  id: string;
  bookingId: string;
  bookingCode: string;
  guestId: string;
  guestName: string;
  fromBedId: string;
  fromBedCode: string;
  toBedId: string;
  toBedCode: string;
  transferDate: string;
  reason: string;
  performedBy: string;
}

export interface CheckinCheckoutRecord {
  id: string;
  bookingId: string;
  bookingCode: string;
  guestId: string;
  bedCode: string;
  cabinCode: string;
  actualCheckin: string; // ISO timestamp
  actualCheckout: string | null; // ISO timestamp or null if in-house
  checkinMethod: "SELF_PORTAL" | "RECEPTION";
  digitalSignature?: string;
  rulesAccepted: boolean;
  verifiedByStaff?: string;
  checkoutByStaff?: string;
}

export interface PaymentTransaction {
  id: string;
  bookingId: string;
  bookingCode: string;
  paymentType: "ADVANCE" | "BALANCE" | "EXTENSION" | "SUPPLEMENTARY";
  paymentMode: PaymentMode;
  collectionBucket: "PROPERTY_COLLECTION" | "OTA_SETTLEMENT";
  amount: number;
  referenceNumber?: string;
  receivedBy: string;
  status: "CAPTURED" | "VOIDED" | "REFUNDED";
  paidAt: string;
}

export interface ReceiptMaster {
  id: string;
  receiptNumber: string; // ADV-2026-0001 | PAY-2026-0001
  receiptKind: "ADVANCE" | "PAYMENT";
  bookingId: string;
  bookingCode: string;
  paymentId: string;
  guestName: string;
  amount: number;
  paymentMode: PaymentMode;
  status: "ISSUED" | "VOIDED";
  voidReason?: string;
  issuedAt: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  hsnSacCode: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  lineTotal: number;
}

export interface InvoiceMaster {
  id: string;
  invoiceNumber: string; // INV-2026-0001
  invoiceType: "TAX_INVOICE" | "SUPPLEMENTARY";
  bookingId: string;
  bookingCode: string;
  guestName: string;
  guestAddress?: string;
  guestGstin?: string;
  subTotal: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  grandTotal: number;
  isImmutable: true;
  status: "ISSUED" | "CREDITED";
  items: InvoiceItem[];
  issuedAt: string;
}

export interface CreditNote {
  id: string;
  creditNoteNumber: string; // CN-2026-0001
  invoiceId: string;
  invoiceNumber: string;
  reason: string;
  amount: number;
  gstAdjustment: number;
  issuedBy: string;
  issuedAt: string;
}

export interface RefundRecord {
  id: string;
  refundNumber: string; // REF-2026-0001
  bookingId: string;
  bookingCode: string;
  creditNoteId?: string;
  amount: number;
  refundMode: string;
  reason: string;
  approvedBy: string;
  refundedAt: string;
}

export interface HousekeepingTask {
  id: string;
  bedId: string;
  bedCode: string;
  cabinCode: string;
  taskType: "CHECKOUT_TURNOVER" | "DEEP_CLEAN" | "LINEN_CHANGE";
  status: "CLEANING_PENDING" | "CLEANING_IN_PROGRESS" | "INSPECTION_PENDING" | "CLEAN_READY";
  assignedTo?: string;
  inspectedBy?: string;
  checklist: {
    linenChanged: boolean;
    mattressSanitized: boolean;
    lockerCleaned: boolean;
    lampAndSocketChecked: boolean;
  };
  notes?: string;
  createdAt: string;
  completedAt?: string;
}

export interface MaintenanceRecord {
  id: string;
  ticketCode: string;
  bedId: string;
  bedCode: string;
  category: "Bed damage" | "Mattress" | "Electrical" | "AC/Fan" | "Plumbing" | "Locks";
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  description: string;
  blocksBed: boolean;
  status: "OPEN" | "IN_REPAIR" | "RESOLVED";
  reportedBy: string;
  resolvedBy?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface NotificationRecord {
  id: string;
  channel: "WHATSAPP" | "SMS" | "EMAIL" | "IN_APP";
  recipient: string;
  templateKey: string;
  subject: string;
  messageBody: string;
  status: "QUEUED" | "SENT" | "DELIVERED" | "FAILED";
  bookingCode?: string;
  createdAt: string;
}

export interface PoliceReportEntry {
  id: string;
  guestId: string;
  serialNumber: number;
  guestFullName: string;
  idType: IdType;
  idNumberMasked: string;
  fullAddress: string;
  state: string;
  district: string;
  pinCode: string;
  mobile: string;
  cabinBedLabel: string;
  actualCheckin: string;
  actualCheckout: string | null;
}

export interface PoliceReport {
  id: string;
  reportCode: string;
  rangeType: "DAILY" | "WEEKLY" | "15_DAY" | "MONTHLY" | "CUSTOM";
  startDate: string;
  endDate: string;
  versionNumber: number;
  parentReportId?: string;
  status: "DRAFT" | "GENERATED" | "SUBMITTED" | "CORRECTED";
  totalGuests: number;
  generatedBy: string;
  submittedAt?: string;
  createdAt: string;
  entries: PoliceReportEntry[];
}

export interface StaffUser {
  id: string;
  staffCode: string;
  fullName: string;
  email: string;
  phone: string;
  roleName: StaffRole;
  isActive: boolean;
  lastLoginAt?: string;
}

export interface RolePermission {
  roleName: StaffRole;
  moduleKey: string;
  moduleLabel: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canApprove: boolean;
  canDecryptId: boolean;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: StaffRole;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface ExpenseRecord {
  id: string;
  expenseCode: string;
  category: string;
  description: string;
  amount: number;
  paymentMode: "Cash" | "UPI" | "Bank Transfer";
  recordedBy: string;
  expenseDate: string;
}

export interface ShiftReconciliation {
  id: string;
  shiftDate: string;
  staffName: string;
  openingCash: number;
  cashInflow: number;
  upiInflow: number;
  bankInflow: number;
  gatewayInflow: number;
  otaPrepaidTracked: number;
  otaPayAtProperty: number;
  refundsCash: number;
  expensesCash: number;
  expectedClosingCash: number;
  actualCountedCash: number;
  discrepancy: number;
  notes?: string;
}

export interface QrPassToken {
  id: string;
  token: string;
  purpose: "CHECKIN" | "CHECKOUT";
  bookingId: string;
  bookingCode: string;
  guestId: string;
  guestName: string;
  guestMobile: string;
  guestGender: "MALE" | "FEMALE" | "OTHER";
  idType: IdType;
  idNumberMasked: string;
  bedCodes: string[];
  registeredDate: string;
  checkInDate: string;
  checkOutDate: string;
  totalAmount: number;
  balanceAmount: number;
  status: "ACTIVE" | "VERIFIED_USED";
  createdAt: string;
  usedAt?: string;
}

export interface BedSnapshot {
  bed: BedMaster;
  visualStatus: BedVisualStatus;
  allocation?: BedAllocation;
  booking?: BookingMaster;
  guest?: GuestMaster;
  housekeepingTask?: HousekeepingTask;
  maintenanceRecord?: MaintenanceRecord;
  transferHistory: BedTransfer[];
  extensionHistory: StayExtension[];
}

export interface HostelSnapshot {
  targetDate: string;
  hostel: HostelMaster;
  cabins: CabinMaster[];
  beds: BedSnapshot[];
  bookings: BookingMaster[];
  guests: GuestMaster[];
  allocations: BedAllocation[];
  extensions: StayExtension[];
  transfers: BedTransfer[];
  checkins: CheckinCheckoutRecord[];
  payments: PaymentTransaction[];
  receipts: ReceiptMaster[];
  invoices: InvoiceMaster[];
  creditNotes: CreditNote[];
  refunds: RefundRecord[];
  housekeepingTasks: HousekeepingTask[];
  maintenanceRecords: MaintenanceRecord[];
  notifications: NotificationRecord[];
  policeReports: PoliceReport[];
  staffUsers: StaffUser[];
  permissions: RolePermission[];
  auditLogs: AuditLog[];
  expenses: ExpenseRecord[];
  reconciliation: ShiftReconciliation;
  qrPasses: QrPassToken[];
  activeTransferArc?: {
    fromBedCode: string;
    toBedCode: string;
    guestName: string;
    timestamp: string;
  };
}
