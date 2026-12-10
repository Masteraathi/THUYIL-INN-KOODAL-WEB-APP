class StaffSession {
  final String staffId;
  final String staffCode;
  final String fullName;
  final String email;
  final String roleName;

  const StaffSession({
    required this.staffId,
    required this.staffCode,
    required this.fullName,
    required this.email,
    required this.roleName,
  });

  factory StaffSession.fromJson(Map<String, dynamic> j) => StaffSession(
        staffId: (j['staffId'] ?? '').toString(),
        staffCode: (j['staffCode'] ?? '').toString(),
        fullName: (j['fullName'] ?? '').toString(),
        email: (j['email'] ?? '').toString(),
        roleName: (j['roleName'] ?? 'RECEPTION').toString(),
      );
}

class ServerHealth {
  final bool ok;
  final String service;
  final String property;
  final String database;
  final bool databaseConfigured;
  final bool databaseConnected;
  final int totalBeds;
  final String timestamp;

  const ServerHealth({
    required this.ok,
    required this.service,
    required this.property,
    required this.database,
    required this.databaseConfigured,
    required this.databaseConnected,
    required this.totalBeds,
    required this.timestamp,
  });

  factory ServerHealth.fromJson(Map<String, dynamic> j) => ServerHealth(
        ok: j['ok'] == true,
        service: (j['service'] ?? '').toString(),
        property: (j['property'] ?? '').toString(),
        database: (j['database'] ?? 'in-memory').toString(),
        databaseConfigured: j['databaseConfigured'] == true,
        databaseConnected: j['databaseConnected'] == true,
        totalBeds: (j['totalBeds'] as num?)?.toInt() ?? 0,
        timestamp: (j['timestamp'] ?? '').toString(),
      );
}

class HostelMaster {
  final String id;
  final String code;
  final String name;
  final String legalName;
  final String gstin;
  final String pan;
  final String address;
  final String city;
  final String district;
  final String state;
  final String pinCode;
  final String phone;
  final String email;
  final String policeStationName;
  final String policeJurisdiction;
  final String checkInTime;
  final String checkOutTime;

  const HostelMaster({
    required this.id,
    required this.code,
    required this.name,
    required this.legalName,
    required this.gstin,
    required this.pan,
    required this.address,
    required this.city,
    required this.district,
    required this.state,
    required this.pinCode,
    required this.phone,
    required this.email,
    required this.policeStationName,
    required this.policeJurisdiction,
    required this.checkInTime,
    required this.checkOutTime,
  });

  factory HostelMaster.fromJson(Map<String, dynamic> j) => HostelMaster(
        id: (j['id'] ?? '').toString(),
        code: (j['code'] ?? '').toString(),
        name: (j['name'] ?? 'Thuyil Inn Koodal').toString(),
        legalName: (j['legalName'] ?? '').toString(),
        gstin: (j['gstin'] ?? '').toString(),
        pan: (j['pan'] ?? '').toString(),
        address: (j['address'] ?? '').toString(),
        city: (j['city'] ?? 'Madurai').toString(),
        district: (j['district'] ?? 'Madurai').toString(),
        state: (j['state'] ?? 'Tamil Nadu').toString(),
        pinCode: (j['pinCode'] ?? '').toString(),
        phone: (j['phone'] ?? '').toString(),
        email: (j['email'] ?? '').toString(),
        policeStationName: (j['policeStationName'] ?? '').toString(),
        policeJurisdiction: (j['policeJurisdiction'] ?? '').toString(),
        checkInTime: (j['checkInTime'] ?? '13:00').toString(),
        checkOutTime: (j['checkOutTime'] ?? '11:00').toString(),
      );
}

class CabinMaster {
  final String id;
  final String code;
  final String name;
  final int floorNumber;
  final String genderRule;
  final int capacity;

  const CabinMaster({
    required this.id,
    required this.code,
    required this.name,
    required this.floorNumber,
    required this.genderRule,
    required this.capacity,
  });

  factory CabinMaster.fromJson(Map<String, dynamic> j) => CabinMaster(
        id: (j['id'] ?? '').toString(),
        code: (j['code'] ?? 'C1').toString(),
        name: (j['name'] ?? '').toString(),
        floorNumber: (j['floorNumber'] as num?)?.toInt() ?? 1,
        genderRule: (j['genderRule'] ?? 'MIXED').toString(),
        capacity: (j['capacity'] as num?)?.toInt() ?? 8,
      );
}

class BedMaster {
  final String id;
  final String cabinId;
  final String cabinCode;
  final String bedCode;
  final int bunkNumber;
  final String level;
  final double baseTariff;
  final String operationalState;

  const BedMaster({
    required this.id,
    required this.cabinId,
    required this.cabinCode,
    required this.bedCode,
    required this.bunkNumber,
    required this.level,
    required this.baseTariff,
    required this.operationalState,
  });

  factory BedMaster.fromJson(Map<String, dynamic> j) => BedMaster(
        id: (j['id'] ?? '').toString(),
        cabinId: (j['cabinId'] ?? '').toString(),
        cabinCode: (j['cabinCode'] ?? 'C1').toString(),
        bedCode: (j['bedCode'] ?? '').toString(),
        bunkNumber: (j['bunkNumber'] as num?)?.toInt() ?? 1,
        level: (j['level'] ?? 'LOWER').toString(),
        baseTariff: (j['baseTariff'] as num?)?.toDouble() ?? 699,
        operationalState: (j['operationalState'] ?? 'READY').toString(),
      );
}

class GuestMaster {
  final String id;
  final String permanentGuestCode;
  final String fullName;
  final String gender;
  final String nationality;
  final String mobile;
  final String? email;
  final String addressLine;
  final String city;
  final String district;
  final String state;
  final String pinCode;
  final String idType;
  final String idNumberMasked;
  final String verificationStatus;
  final int totalStays;
  final String createdAt;

  const GuestMaster({
    required this.id,
    required this.permanentGuestCode,
    required this.fullName,
    required this.gender,
    required this.nationality,
    required this.mobile,
    this.email,
    required this.addressLine,
    required this.city,
    required this.district,
    required this.state,
    required this.pinCode,
    required this.idType,
    required this.idNumberMasked,
    required this.verificationStatus,
    required this.totalStays,
    required this.createdAt,
  });

  factory GuestMaster.fromJson(Map<String, dynamic> j) => GuestMaster(
        id: (j['id'] ?? '').toString(),
        permanentGuestCode: (j['permanentGuestCode'] ?? '').toString(),
        fullName: (j['fullName'] ?? '').toString(),
        gender: (j['gender'] ?? 'MALE').toString(),
        nationality: (j['nationality'] ?? 'Indian').toString(),
        mobile: (j['mobile'] ?? '').toString(),
        email: j['email']?.toString(),
        addressLine: (j['addressLine'] ?? '').toString(),
        city: (j['city'] ?? '').toString(),
        district: (j['district'] ?? '').toString(),
        state: (j['state'] ?? '').toString(),
        pinCode: (j['pinCode'] ?? '').toString(),
        idType: (j['idType'] ?? 'AADHAAR').toString(),
        idNumberMasked: (j['idNumberMasked'] ?? '').toString(),
        verificationStatus: (j['verificationStatus'] ?? 'PENDING').toString(),
        totalStays: (j['totalStays'] as num?)?.toInt() ?? 1,
        createdAt: (j['createdAt'] ?? '').toString(),
      );
}

class BookingMaster {
  final String id;
  final String bookingCode;
  final String source;
  final String? otaReference;
  final String status;
  final String primaryGuestId;
  final String primaryGuestName;
  final String primaryMobile;
  final String checkInDate;
  final String checkOutDate;
  final int nights;
  final int bedCount;
  final double totalAmount;
  final double taxAmount;
  final double paidAmount;
  final double balanceAmount;
  final String otaCollectionMode;
  final String selfCheckinToken;
  final String selfCheckinStatus;
  final String? digitalSignature;
  final bool? rulesAccepted;
  final String? notes;
  final String createdAt;

  const BookingMaster({
    required this.id,
    required this.bookingCode,
    required this.source,
    this.otaReference,
    required this.status,
    required this.primaryGuestId,
    required this.primaryGuestName,
    required this.primaryMobile,
    required this.checkInDate,
    required this.checkOutDate,
    required this.nights,
    required this.bedCount,
    required this.totalAmount,
    required this.taxAmount,
    required this.paidAmount,
    required this.balanceAmount,
    required this.otaCollectionMode,
    required this.selfCheckinToken,
    required this.selfCheckinStatus,
    this.digitalSignature,
    this.rulesAccepted,
    this.notes,
    required this.createdAt,
  });

  factory BookingMaster.fromJson(Map<String, dynamic> j) => BookingMaster(
        id: (j['id'] ?? '').toString(),
        bookingCode: (j['bookingCode'] ?? '').toString(),
        source: (j['source'] ?? '').toString(),
        otaReference: j['otaReference']?.toString(),
        status: (j['status'] ?? '').toString(),
        primaryGuestId: (j['primaryGuestId'] ?? '').toString(),
        primaryGuestName: (j['primaryGuestName'] ?? '').toString(),
        primaryMobile: (j['primaryMobile'] ?? '').toString(),
        checkInDate: (j['checkInDate'] ?? '').toString(),
        checkOutDate: (j['checkOutDate'] ?? '').toString(),
        nights: (j['nights'] as num?)?.toInt() ?? 1,
        bedCount: (j['bedCount'] as num?)?.toInt() ?? 1,
        totalAmount: (j['totalAmount'] as num?)?.toDouble() ?? 0,
        taxAmount: (j['taxAmount'] as num?)?.toDouble() ?? 0,
        paidAmount: (j['paidAmount'] as num?)?.toDouble() ?? 0,
        balanceAmount: (j['balanceAmount'] as num?)?.toDouble() ?? 0,
        otaCollectionMode: (j['otaCollectionMode'] ?? 'PAY_AT_PROPERTY').toString(),
        selfCheckinToken: (j['selfCheckinToken'] ?? '').toString(),
        selfCheckinStatus: (j['selfCheckinStatus'] ?? 'NOT_STARTED').toString(),
        digitalSignature: j['digitalSignature']?.toString(),
        rulesAccepted: j['rulesAccepted'] as bool?,
        notes: j['notes']?.toString(),
        createdAt: (j['createdAt'] ?? '').toString(),
      );
}

class BedAllocation {
  final String id;
  final String bookingId;
  final String bedId;
  final String bedCode;
  final String guestId;
  final String startDate;
  final String endDate;
  final String allocationState;
  final double nightlyRate;

  const BedAllocation({
    required this.id,
    required this.bookingId,
    required this.bedId,
    required this.bedCode,
    required this.guestId,
    required this.startDate,
    required this.endDate,
    required this.allocationState,
    required this.nightlyRate,
  });

  factory BedAllocation.fromJson(Map<String, dynamic> j) => BedAllocation(
        id: (j['id'] ?? '').toString(),
        bookingId: (j['bookingId'] ?? '').toString(),
        bedId: (j['bedId'] ?? '').toString(),
        bedCode: (j['bedCode'] ?? '').toString(),
        guestId: (j['guestId'] ?? '').toString(),
        startDate: (j['startDate'] ?? '').toString(),
        endDate: (j['endDate'] ?? '').toString(),
        allocationState: (j['allocationState'] ?? '').toString(),
        nightlyRate: (j['nightlyRate'] as num?)?.toDouble() ?? 0,
      );
}

class StayExtension {
  final String id;
  final String bookingId;
  final String bookingCode;
  final String guestName;
  final String previousEndDate;
  final String requestedEndDate;
  final int extraNights;
  final double extraCharge;
  final bool sameBedAvailable;
  final String assignedBedCode;
  final String? suggestedAltBedCode;
  final String status;

  const StayExtension({
    required this.id,
    required this.bookingId,
    required this.bookingCode,
    required this.guestName,
    required this.previousEndDate,
    required this.requestedEndDate,
    required this.extraNights,
    required this.extraCharge,
    required this.sameBedAvailable,
    required this.assignedBedCode,
    this.suggestedAltBedCode,
    required this.status,
  });

  factory StayExtension.fromJson(Map<String, dynamic> j) => StayExtension(
        id: (j['id'] ?? '').toString(),
        bookingId: (j['bookingId'] ?? '').toString(),
        bookingCode: (j['bookingCode'] ?? '').toString(),
        guestName: (j['guestName'] ?? '').toString(),
        previousEndDate: (j['previousEndDate'] ?? '').toString(),
        requestedEndDate: (j['requestedEndDate'] ?? '').toString(),
        extraNights: (j['extraNights'] as num?)?.toInt() ?? 1,
        extraCharge: (j['extraCharge'] as num?)?.toDouble() ?? 0,
        sameBedAvailable: j['sameBedAvailable'] == true,
        assignedBedCode: (j['assignedBedCode'] ?? '').toString(),
        suggestedAltBedCode: j['suggestedAltBedCode']?.toString(),
        status: (j['status'] ?? 'PENDING').toString(),
      );
}

class BedTransfer {
  final String id;
  final String bookingCode;
  final String guestName;
  final String fromBedCode;
  final String toBedCode;
  final String transferDate;
  final String reason;
  final String performedBy;

  const BedTransfer({
    required this.id,
    required this.bookingCode,
    required this.guestName,
    required this.fromBedCode,
    required this.toBedCode,
    required this.transferDate,
    required this.reason,
    required this.performedBy,
  });

  factory BedTransfer.fromJson(Map<String, dynamic> j) => BedTransfer(
        id: (j['id'] ?? '').toString(),
        bookingCode: (j['bookingCode'] ?? '').toString(),
        guestName: (j['guestName'] ?? '').toString(),
        fromBedCode: (j['fromBedCode'] ?? '').toString(),
        toBedCode: (j['toBedCode'] ?? '').toString(),
        transferDate: (j['transferDate'] ?? '').toString(),
        reason: (j['reason'] ?? '').toString(),
        performedBy: (j['performedBy'] ?? '').toString(),
      );
}

class CheckinCheckoutRecord {
  final String id;
  final String bookingId;
  final String bookingCode;
  final String bedCode;
  final String cabinCode;
  final String actualCheckin;
  final String? actualCheckout;
  final String checkinMethod;

  const CheckinCheckoutRecord({
    required this.id,
    required this.bookingId,
    required this.bookingCode,
    required this.bedCode,
    required this.cabinCode,
    required this.actualCheckin,
    this.actualCheckout,
    required this.checkinMethod,
  });

  factory CheckinCheckoutRecord.fromJson(Map<String, dynamic> j) => CheckinCheckoutRecord(
        id: (j['id'] ?? '').toString(),
        bookingId: (j['bookingId'] ?? '').toString(),
        bookingCode: (j['bookingCode'] ?? '').toString(),
        bedCode: (j['bedCode'] ?? '').toString(),
        cabinCode: (j['cabinCode'] ?? '').toString(),
        actualCheckin: (j['actualCheckin'] ?? '').toString(),
        actualCheckout: j['actualCheckout']?.toString(),
        checkinMethod: (j['checkinMethod'] ?? 'RECEPTION').toString(),
      );
}

class PaymentTransaction {
  final String id;
  final String bookingId;
  final String bookingCode;
  final String paymentType;
  final String paymentMode;
  final String collectionBucket;
  final double amount;
  final String? referenceNumber;
  final String receivedBy;
  final String status;
  final String paidAt;

  const PaymentTransaction({
    required this.id,
    required this.bookingId,
    required this.bookingCode,
    required this.paymentType,
    required this.paymentMode,
    required this.collectionBucket,
    required this.amount,
    this.referenceNumber,
    required this.receivedBy,
    required this.status,
    required this.paidAt,
  });

  factory PaymentTransaction.fromJson(Map<String, dynamic> j) => PaymentTransaction(
        id: (j['id'] ?? '').toString(),
        bookingId: (j['bookingId'] ?? '').toString(),
        bookingCode: (j['bookingCode'] ?? '').toString(),
        paymentType: (j['paymentType'] ?? '').toString(),
        paymentMode: (j['paymentMode'] ?? '').toString(),
        collectionBucket: (j['collectionBucket'] ?? '').toString(),
        amount: (j['amount'] as num?)?.toDouble() ?? 0,
        referenceNumber: j['referenceNumber']?.toString(),
        receivedBy: (j['receivedBy'] ?? '').toString(),
        status: (j['status'] ?? '').toString(),
        paidAt: (j['paidAt'] ?? '').toString(),
      );
}

class ReceiptMaster {
  final String id;
  final String receiptNumber;
  final String receiptKind;
  final String bookingId;
  final String bookingCode;
  final String guestName;
  final double amount;
  final String paymentMode;
  final String status;
  final String? voidReason;
  final String issuedAt;

  const ReceiptMaster({
    required this.id,
    required this.receiptNumber,
    required this.receiptKind,
    required this.bookingId,
    required this.bookingCode,
    required this.guestName,
    required this.amount,
    required this.paymentMode,
    required this.status,
    this.voidReason,
    required this.issuedAt,
  });

  factory ReceiptMaster.fromJson(Map<String, dynamic> j) => ReceiptMaster(
        id: (j['id'] ?? '').toString(),
        receiptNumber: (j['receiptNumber'] ?? '').toString(),
        receiptKind: (j['receiptKind'] ?? '').toString(),
        bookingId: (j['bookingId'] ?? '').toString(),
        bookingCode: (j['bookingCode'] ?? '').toString(),
        guestName: (j['guestName'] ?? '').toString(),
        amount: (j['amount'] as num?)?.toDouble() ?? 0,
        paymentMode: (j['paymentMode'] ?? '').toString(),
        status: (j['status'] ?? 'ISSUED').toString(),
        voidReason: j['voidReason']?.toString(),
        issuedAt: (j['issuedAt'] ?? '').toString(),
      );
}

class InvoiceMaster {
  final String id;
  final String invoiceNumber;
  final String invoiceType;
  final String bookingId;
  final String bookingCode;
  final String guestName;
  final double subTotal;
  final double cgstAmount;
  final double sgstAmount;
  final double igstAmount;
  final double grandTotal;
  final String status;
  final String issuedAt;

  const InvoiceMaster({
    required this.id,
    required this.invoiceNumber,
    required this.invoiceType,
    required this.bookingId,
    required this.bookingCode,
    required this.guestName,
    required this.subTotal,
    required this.cgstAmount,
    required this.sgstAmount,
    required this.igstAmount,
    required this.grandTotal,
    required this.status,
    required this.issuedAt,
  });

  factory InvoiceMaster.fromJson(Map<String, dynamic> j) => InvoiceMaster(
        id: (j['id'] ?? '').toString(),
        invoiceNumber: (j['invoiceNumber'] ?? '').toString(),
        invoiceType: (j['invoiceType'] ?? '').toString(),
        bookingId: (j['bookingId'] ?? '').toString(),
        bookingCode: (j['bookingCode'] ?? '').toString(),
        guestName: (j['guestName'] ?? '').toString(),
        subTotal: (j['subTotal'] as num?)?.toDouble() ?? 0,
        cgstAmount: (j['cgstAmount'] as num?)?.toDouble() ?? 0,
        sgstAmount: (j['sgstAmount'] as num?)?.toDouble() ?? 0,
        igstAmount: (j['igstAmount'] as num?)?.toDouble() ?? 0,
        grandTotal: (j['grandTotal'] as num?)?.toDouble() ?? 0,
        status: (j['status'] ?? 'ISSUED').toString(),
        issuedAt: (j['issuedAt'] ?? '').toString(),
      );
}

class CreditNote {
  final String id;
  final String creditNoteNumber;
  final String invoiceNumber;
  final String reason;
  final double amount;
  final String issuedBy;
  final String issuedAt;

  const CreditNote({
    required this.id,
    required this.creditNoteNumber,
    required this.invoiceNumber,
    required this.reason,
    required this.amount,
    required this.issuedBy,
    required this.issuedAt,
  });

  factory CreditNote.fromJson(Map<String, dynamic> j) => CreditNote(
        id: (j['id'] ?? '').toString(),
        creditNoteNumber: (j['creditNoteNumber'] ?? '').toString(),
        invoiceNumber: (j['invoiceNumber'] ?? '').toString(),
        reason: (j['reason'] ?? '').toString(),
        amount: (j['amount'] as num?)?.toDouble() ?? 0,
        issuedBy: (j['issuedBy'] ?? '').toString(),
        issuedAt: (j['issuedAt'] ?? '').toString(),
      );
}

class RefundRecord {
  final String id;
  final String refundNumber;
  final String bookingCode;
  final double amount;
  final String refundMode;
  final String reason;
  final String refundedAt;

  const RefundRecord({
    required this.id,
    required this.refundNumber,
    required this.bookingCode,
    required this.amount,
    required this.refundMode,
    required this.reason,
    required this.refundedAt,
  });

  factory RefundRecord.fromJson(Map<String, dynamic> j) => RefundRecord(
        id: (j['id'] ?? '').toString(),
        refundNumber: (j['refundNumber'] ?? '').toString(),
        bookingCode: (j['bookingCode'] ?? '').toString(),
        amount: (j['amount'] as num?)?.toDouble() ?? 0,
        refundMode: (j['refundMode'] ?? '').toString(),
        reason: (j['reason'] ?? '').toString(),
        refundedAt: (j['refundedAt'] ?? '').toString(),
      );
}

class HousekeepingTask {
  final String id;
  final String bedId;
  final String bedCode;
  final String cabinCode;
  final String taskType;
  final String status;
  final String? assignedTo;
  final String? inspectedBy;
  final String? notes;
  final String createdAt;

  const HousekeepingTask({
    required this.id,
    required this.bedId,
    required this.bedCode,
    required this.cabinCode,
    required this.taskType,
    required this.status,
    this.assignedTo,
    this.inspectedBy,
    this.notes,
    required this.createdAt,
  });

  factory HousekeepingTask.fromJson(Map<String, dynamic> j) => HousekeepingTask(
        id: (j['id'] ?? '').toString(),
        bedId: (j['bedId'] ?? '').toString(),
        bedCode: (j['bedCode'] ?? '').toString(),
        cabinCode: (j['cabinCode'] ?? '').toString(),
        taskType: (j['taskType'] ?? '').toString(),
        status: (j['status'] ?? 'CLEANING_PENDING').toString(),
        assignedTo: j['assignedTo']?.toString(),
        inspectedBy: j['inspectedBy']?.toString(),
        notes: j['notes']?.toString(),
        createdAt: (j['createdAt'] ?? '').toString(),
      );
}

class MaintenanceRecord {
  final String id;
  final String ticketCode;
  final String bedCode;
  final String category;
  final String severity;
  final String description;
  final bool blocksBed;
  final String status;
  final String reportedBy;
  final String createdAt;

  const MaintenanceRecord({
    required this.id,
    required this.ticketCode,
    required this.bedCode,
    required this.category,
    required this.severity,
    required this.description,
    required this.blocksBed,
    required this.status,
    required this.reportedBy,
    required this.createdAt,
  });

  factory MaintenanceRecord.fromJson(Map<String, dynamic> j) => MaintenanceRecord(
        id: (j['id'] ?? '').toString(),
        ticketCode: (j['ticketCode'] ?? '').toString(),
        bedCode: (j['bedCode'] ?? '').toString(),
        category: (j['category'] ?? '').toString(),
        severity: (j['severity'] ?? 'MEDIUM').toString(),
        description: (j['description'] ?? '').toString(),
        blocksBed: j['blocksBed'] == true,
        status: (j['status'] ?? 'OPEN').toString(),
        reportedBy: (j['reportedBy'] ?? '').toString(),
        createdAt: (j['createdAt'] ?? '').toString(),
      );
}

class NotificationRecord {
  final String id;
  final String channel;
  final String recipient;
  final String subject;
  final String messageBody;
  final String status;
  final String? bookingCode;
  final String createdAt;

  const NotificationRecord({
    required this.id,
    required this.channel,
    required this.recipient,
    required this.subject,
    required this.messageBody,
    required this.status,
    this.bookingCode,
    required this.createdAt,
  });

  factory NotificationRecord.fromJson(Map<String, dynamic> j) => NotificationRecord(
        id: (j['id'] ?? '').toString(),
        channel: (j['channel'] ?? 'WHATSAPP').toString(),
        recipient: (j['recipient'] ?? '').toString(),
        subject: (j['subject'] ?? '').toString(),
        messageBody: (j['messageBody'] ?? '').toString(),
        status: (j['status'] ?? 'SENT').toString(),
        bookingCode: j['bookingCode']?.toString(),
        createdAt: (j['createdAt'] ?? '').toString(),
      );
}

class PoliceReportEntry {
  final String id;
  final int serialNumber;
  final String guestFullName;
  final String idType;
  final String idNumberMasked;
  final String fullAddress;
  final String state;
  final String district;
  final String pinCode;
  final String mobile;
  final String cabinBedLabel;
  final String actualCheckin;
  final String? actualCheckout;

  const PoliceReportEntry({
    required this.id,
    required this.serialNumber,
    required this.guestFullName,
    required this.idType,
    required this.idNumberMasked,
    required this.fullAddress,
    required this.state,
    required this.district,
    required this.pinCode,
    required this.mobile,
    required this.cabinBedLabel,
    required this.actualCheckin,
    this.actualCheckout,
  });

  factory PoliceReportEntry.fromJson(Map<String, dynamic> j) => PoliceReportEntry(
        id: (j['id'] ?? '').toString(),
        serialNumber: (j['serialNumber'] as num?)?.toInt() ?? 0,
        guestFullName: (j['guestFullName'] ?? '').toString(),
        idType: (j['idType'] ?? '').toString(),
        idNumberMasked: (j['idNumberMasked'] ?? '').toString(),
        fullAddress: (j['fullAddress'] ?? '').toString(),
        state: (j['state'] ?? '').toString(),
        district: (j['district'] ?? '').toString(),
        pinCode: (j['pinCode'] ?? '').toString(),
        mobile: (j['mobile'] ?? '').toString(),
        cabinBedLabel: (j['cabinBedLabel'] ?? '').toString(),
        actualCheckin: (j['actualCheckin'] ?? '').toString(),
        actualCheckout: j['actualCheckout']?.toString(),
      );
}

class PoliceReport {
  final String id;
  final String reportCode;
  final String rangeType;
  final String startDate;
  final String endDate;
  final int versionNumber;
  final String status;
  final int totalGuests;
  final String generatedBy;
  final String createdAt;
  final List<PoliceReportEntry> entries;

  const PoliceReport({
    required this.id,
    required this.reportCode,
    required this.rangeType,
    required this.startDate,
    required this.endDate,
    required this.versionNumber,
    required this.status,
    required this.totalGuests,
    required this.generatedBy,
    required this.createdAt,
    required this.entries,
  });

  factory PoliceReport.fromJson(Map<String, dynamic> j) => PoliceReport(
        id: (j['id'] ?? '').toString(),
        reportCode: (j['reportCode'] ?? '').toString(),
        rangeType: (j['rangeType'] ?? '').toString(),
        startDate: (j['startDate'] ?? '').toString(),
        endDate: (j['endDate'] ?? '').toString(),
        versionNumber: (j['versionNumber'] as num?)?.toInt() ?? 1,
        status: (j['status'] ?? 'GENERATED').toString(),
        totalGuests: (j['totalGuests'] as num?)?.toInt() ?? 0,
        generatedBy: (j['generatedBy'] ?? '').toString(),
        createdAt: (j['createdAt'] ?? '').toString(),
        entries: (j['entries'] as List<dynamic>? ?? [])
            .map((e) => PoliceReportEntry.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class StaffUser {
  final String id;
  final String staffCode;
  final String fullName;
  final String email;
  final String phone;
  final String roleName;
  final bool isActive;

  const StaffUser({
    required this.id,
    required this.staffCode,
    required this.fullName,
    required this.email,
    required this.phone,
    required this.roleName,
    required this.isActive,
  });

  factory StaffUser.fromJson(Map<String, dynamic> j) => StaffUser(
        id: (j['id'] ?? '').toString(),
        staffCode: (j['staffCode'] ?? '').toString(),
        fullName: (j['fullName'] ?? '').toString(),
        email: (j['email'] ?? '').toString(),
        phone: (j['phone'] ?? '').toString(),
        roleName: (j['roleName'] ?? 'RECEPTION').toString(),
        isActive: j['isActive'] != false,
      );
}

class RolePermission {
  final String roleName;
  final String moduleKey;
  final String moduleLabel;
  final bool canView;
  final bool canCreate;
  final bool canEdit;
  final bool canApprove;
  final bool canDecryptId;

  const RolePermission({
    required this.roleName,
    required this.moduleKey,
    required this.moduleLabel,
    required this.canView,
    required this.canCreate,
    required this.canEdit,
    required this.canApprove,
    required this.canDecryptId,
  });

  factory RolePermission.fromJson(Map<String, dynamic> j) => RolePermission(
        roleName: (j['roleName'] ?? '').toString(),
        moduleKey: (j['moduleKey'] ?? '').toString(),
        moduleLabel: (j['moduleLabel'] ?? '').toString(),
        canView: j['canView'] == true,
        canCreate: j['canCreate'] == true,
        canEdit: j['canEdit'] == true,
        canApprove: j['canApprove'] == true,
        canDecryptId: j['canDecryptId'] == true,
      );
}

class AuditLog {
  final String id;
  final String actorName;
  final String actorRole;
  final String action;
  final String entityType;
  final String entityId;
  final String createdAt;

  const AuditLog({
    required this.id,
    required this.actorName,
    required this.actorRole,
    required this.action,
    required this.entityType,
    required this.entityId,
    required this.createdAt,
  });

  factory AuditLog.fromJson(Map<String, dynamic> j) => AuditLog(
        id: (j['id'] ?? '').toString(),
        actorName: (j['actorName'] ?? '').toString(),
        actorRole: (j['actorRole'] ?? '').toString(),
        action: (j['action'] ?? '').toString(),
        entityType: (j['entityType'] ?? '').toString(),
        entityId: (j['entityId'] ?? '').toString(),
        createdAt: (j['createdAt'] ?? '').toString(),
      );
}

class ExpenseRecord {
  final String id;
  final String expenseCode;
  final String category;
  final String description;
  final double amount;
  final String paymentMode;
  final String recordedBy;
  final String expenseDate;

  const ExpenseRecord({
    required this.id,
    required this.expenseCode,
    required this.category,
    required this.description,
    required this.amount,
    required this.paymentMode,
    required this.recordedBy,
    required this.expenseDate,
  });

  factory ExpenseRecord.fromJson(Map<String, dynamic> j) => ExpenseRecord(
        id: (j['id'] ?? '').toString(),
        expenseCode: (j['expenseCode'] ?? '').toString(),
        category: (j['category'] ?? '').toString(),
        description: (j['description'] ?? '').toString(),
        amount: (j['amount'] as num?)?.toDouble() ?? 0,
        paymentMode: (j['paymentMode'] ?? 'Cash').toString(),
        recordedBy: (j['recordedBy'] ?? '').toString(),
        expenseDate: (j['expenseDate'] ?? '').toString(),
      );
}

class ShiftReconciliation {
  final String shiftDate;
  final String staffName;
  final double openingCash;
  final double cashInflow;
  final double upiInflow;
  final double bankInflow;
  final double gatewayInflow;
  final double otaPrepaidTracked;
  final double otaPayAtProperty;
  final double refundsCash;
  final double expensesCash;
  final double expectedClosingCash;
  final double actualCountedCash;
  final double discrepancy;

  const ShiftReconciliation({
    required this.shiftDate,
    required this.staffName,
    required this.openingCash,
    required this.cashInflow,
    required this.upiInflow,
    required this.bankInflow,
    required this.gatewayInflow,
    required this.otaPrepaidTracked,
    required this.otaPayAtProperty,
    required this.refundsCash,
    required this.expensesCash,
    required this.expectedClosingCash,
    required this.actualCountedCash,
    required this.discrepancy,
  });

  factory ShiftReconciliation.fromJson(Map<String, dynamic> j) => ShiftReconciliation(
        shiftDate: (j['shiftDate'] ?? '').toString(),
        staffName: (j['staffName'] ?? '').toString(),
        openingCash: (j['openingCash'] as num?)?.toDouble() ?? 0,
        cashInflow: (j['cashInflow'] as num?)?.toDouble() ?? 0,
        upiInflow: (j['upiInflow'] as num?)?.toDouble() ?? 0,
        bankInflow: (j['bankInflow'] as num?)?.toDouble() ?? 0,
        gatewayInflow: (j['gatewayInflow'] as num?)?.toDouble() ?? 0,
        otaPrepaidTracked: (j['otaPrepaidTracked'] as num?)?.toDouble() ?? 0,
        otaPayAtProperty: (j['otaPayAtProperty'] as num?)?.toDouble() ?? 0,
        refundsCash: (j['refundsCash'] as num?)?.toDouble() ?? 0,
        expensesCash: (j['expensesCash'] as num?)?.toDouble() ?? 0,
        expectedClosingCash: (j['expectedClosingCash'] as num?)?.toDouble() ?? 0,
        actualCountedCash: (j['actualCountedCash'] as num?)?.toDouble() ?? 0,
        discrepancy: (j['discrepancy'] as num?)?.toDouble() ?? 0,
      );
}

class QrPassToken {
  final String id;
  final String token;
  final String purpose;
  final String bookingId;
  final String bookingCode;
  final String guestId;
  final String guestName;
  final String guestMobile;
  final String guestGender;
  final String idType;
  final String idNumberMasked;
  final List<String> bedCodes;
  final String registeredDate;
  final String checkInDate;
  final String checkOutDate;
  final double totalAmount;
  final double balanceAmount;
  final String status;
  final String createdAt;
  final String? usedAt;

  const QrPassToken({
    required this.id,
    required this.token,
    required this.purpose,
    required this.bookingId,
    required this.bookingCode,
    required this.guestId,
    required this.guestName,
    required this.guestMobile,
    required this.guestGender,
    required this.idType,
    required this.idNumberMasked,
    required this.bedCodes,
    required this.registeredDate,
    required this.checkInDate,
    required this.checkOutDate,
    required this.totalAmount,
    required this.balanceAmount,
    required this.status,
    required this.createdAt,
    this.usedAt,
  });

  factory QrPassToken.fromJson(Map<String, dynamic> j) => QrPassToken(
        id: (j['id'] ?? '').toString(),
        token: (j['token'] ?? '').toString(),
        purpose: (j['purpose'] ?? 'CHECKIN').toString(),
        bookingId: (j['bookingId'] ?? '').toString(),
        bookingCode: (j['bookingCode'] ?? '').toString(),
        guestId: (j['guestId'] ?? '').toString(),
        guestName: (j['guestName'] ?? '').toString(),
        guestMobile: (j['guestMobile'] ?? '').toString(),
        guestGender: (j['guestGender'] ?? 'MALE').toString(),
        idType: (j['idType'] ?? 'AADHAAR').toString(),
        idNumberMasked: (j['idNumberMasked'] ?? '').toString(),
        bedCodes: (j['bedCodes'] as List<dynamic>? ?? []).map((e) => e.toString()).toList(),
        registeredDate: (j['registeredDate'] ?? '').toString(),
        checkInDate: (j['checkInDate'] ?? '').toString(),
        checkOutDate: (j['checkOutDate'] ?? '').toString(),
        totalAmount: (j['totalAmount'] as num?)?.toDouble() ?? 0,
        balanceAmount: (j['balanceAmount'] as num?)?.toDouble() ?? 0,
        status: (j['status'] ?? 'ACTIVE').toString(),
        createdAt: (j['createdAt'] ?? '').toString(),
        usedAt: j['usedAt']?.toString(),
      );
}

class TransferArc {
  final String fromBedCode;
  final String toBedCode;
  final String guestName;
  final String timestamp;

  const TransferArc({
    required this.fromBedCode,
    required this.toBedCode,
    required this.guestName,
    required this.timestamp,
  });

  factory TransferArc.fromJson(Map<String, dynamic> j) => TransferArc(
        fromBedCode: (j['fromBedCode'] ?? '').toString(),
        toBedCode: (j['toBedCode'] ?? '').toString(),
        guestName: (j['guestName'] ?? '').toString(),
        timestamp: (j['timestamp'] ?? '').toString(),
      );
}

class BedSnapshot {
  final BedMaster bed;
  final String visualStatus;
  final BedAllocation? allocation;
  final BookingMaster? booking;
  final GuestMaster? guest;
  final HousekeepingTask? housekeepingTask;
  final MaintenanceRecord? maintenanceRecord;
  final List<BedTransfer> transferHistory;
  final List<StayExtension> extensionHistory;

  const BedSnapshot({
    required this.bed,
    required this.visualStatus,
    this.allocation,
    this.booking,
    this.guest,
    this.housekeepingTask,
    this.maintenanceRecord,
    required this.transferHistory,
    required this.extensionHistory,
  });

  factory BedSnapshot.fromJson(Map<String, dynamic> j) => BedSnapshot(
        bed: BedMaster.fromJson(j['bed'] as Map<String, dynamic>),
        visualStatus: (j['visualStatus'] ?? 'AVAILABLE').toString(),
        allocation: j['allocation'] != null
            ? BedAllocation.fromJson(j['allocation'] as Map<String, dynamic>)
            : null,
        booking: j['booking'] != null
            ? BookingMaster.fromJson(j['booking'] as Map<String, dynamic>)
            : null,
        guest: j['guest'] != null
            ? GuestMaster.fromJson(j['guest'] as Map<String, dynamic>)
            : null,
        housekeepingTask: j['housekeepingTask'] != null
            ? HousekeepingTask.fromJson(j['housekeepingTask'] as Map<String, dynamic>)
            : null,
        maintenanceRecord: j['maintenanceRecord'] != null
            ? MaintenanceRecord.fromJson(j['maintenanceRecord'] as Map<String, dynamic>)
            : null,
        transferHistory: (j['transferHistory'] as List<dynamic>? ?? [])
            .map((e) => BedTransfer.fromJson(e as Map<String, dynamic>))
            .toList(),
        extensionHistory: (j['extensionHistory'] as List<dynamic>? ?? [])
            .map((e) => StayExtension.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}

class HostelSnapshot {
  final String targetDate;
  final HostelMaster hostel;
  final List<CabinMaster> cabins;
  final List<BedSnapshot> beds;
  final List<BookingMaster> bookings;
  final List<GuestMaster> guests;
  final List<BedAllocation> allocations;
  final List<StayExtension> extensions;
  final List<BedTransfer> transfers;
  final List<CheckinCheckoutRecord> checkins;
  final List<PaymentTransaction> payments;
  final List<ReceiptMaster> receipts;
  final List<InvoiceMaster> invoices;
  final List<CreditNote> creditNotes;
  final List<RefundRecord> refunds;
  final List<HousekeepingTask> housekeepingTasks;
  final List<MaintenanceRecord> maintenanceRecords;
  final List<NotificationRecord> notifications;
  final List<PoliceReport> policeReports;
  final List<StaffUser> staffUsers;
  final List<RolePermission> permissions;
  final List<AuditLog> auditLogs;
  final List<ExpenseRecord> expenses;
  final ShiftReconciliation reconciliation;
  final List<QrPassToken> qrPasses;
  final TransferArc? activeTransferArc;

  const HostelSnapshot({
    required this.targetDate,
    required this.hostel,
    required this.cabins,
    required this.beds,
    required this.bookings,
    required this.guests,
    required this.allocations,
    required this.extensions,
    required this.transfers,
    required this.checkins,
    required this.payments,
    required this.receipts,
    required this.invoices,
    required this.creditNotes,
    required this.refunds,
    required this.housekeepingTasks,
    required this.maintenanceRecords,
    required this.notifications,
    required this.policeReports,
    required this.staffUsers,
    required this.permissions,
    required this.auditLogs,
    required this.expenses,
    required this.reconciliation,
    required this.qrPasses,
    this.activeTransferArc,
  });

  factory HostelSnapshot.fromJson(Map<String, dynamic> j) => HostelSnapshot(
        targetDate: (j['targetDate'] ?? '').toString(),
        hostel: HostelMaster.fromJson(j['hostel'] as Map<String, dynamic>),
        cabins: (j['cabins'] as List<dynamic>? ?? [])
            .map((e) => CabinMaster.fromJson(e as Map<String, dynamic>))
            .toList(),
        beds: (j['beds'] as List<dynamic>? ?? [])
            .map((e) => BedSnapshot.fromJson(e as Map<String, dynamic>))
            .toList(),
        bookings: (j['bookings'] as List<dynamic>? ?? [])
            .map((e) => BookingMaster.fromJson(e as Map<String, dynamic>))
            .toList(),
        guests: (j['guests'] as List<dynamic>? ?? [])
            .map((e) => GuestMaster.fromJson(e as Map<String, dynamic>))
            .toList(),
        allocations: (j['allocations'] as List<dynamic>? ?? [])
            .map((e) => BedAllocation.fromJson(e as Map<String, dynamic>))
            .toList(),
        extensions: (j['extensions'] as List<dynamic>? ?? [])
            .map((e) => StayExtension.fromJson(e as Map<String, dynamic>))
            .toList(),
        transfers: (j['transfers'] as List<dynamic>? ?? [])
            .map((e) => BedTransfer.fromJson(e as Map<String, dynamic>))
            .toList(),
        checkins: (j['checkins'] as List<dynamic>? ?? [])
            .map((e) => CheckinCheckoutRecord.fromJson(e as Map<String, dynamic>))
            .toList(),
        payments: (j['payments'] as List<dynamic>? ?? [])
            .map((e) => PaymentTransaction.fromJson(e as Map<String, dynamic>))
            .toList(),
        receipts: (j['receipts'] as List<dynamic>? ?? [])
            .map((e) => ReceiptMaster.fromJson(e as Map<String, dynamic>))
            .toList(),
        invoices: (j['invoices'] as List<dynamic>? ?? [])
            .map((e) => InvoiceMaster.fromJson(e as Map<String, dynamic>))
            .toList(),
        creditNotes: (j['creditNotes'] as List<dynamic>? ?? [])
            .map((e) => CreditNote.fromJson(e as Map<String, dynamic>))
            .toList(),
        refunds: (j['refunds'] as List<dynamic>? ?? [])
            .map((e) => RefundRecord.fromJson(e as Map<String, dynamic>))
            .toList(),
        housekeepingTasks: (j['housekeepingTasks'] as List<dynamic>? ?? [])
            .map((e) => HousekeepingTask.fromJson(e as Map<String, dynamic>))
            .toList(),
        maintenanceRecords: (j['maintenanceRecords'] as List<dynamic>? ?? [])
            .map((e) => MaintenanceRecord.fromJson(e as Map<String, dynamic>))
            .toList(),
        notifications: (j['notifications'] as List<dynamic>? ?? [])
            .map((e) => NotificationRecord.fromJson(e as Map<String, dynamic>))
            .toList(),
        policeReports: (j['policeReports'] as List<dynamic>? ?? [])
            .map((e) => PoliceReport.fromJson(e as Map<String, dynamic>))
            .toList(),
        staffUsers: (j['staffUsers'] as List<dynamic>? ?? [])
            .map((e) => StaffUser.fromJson(e as Map<String, dynamic>))
            .toList(),
        permissions: (j['permissions'] as List<dynamic>? ?? [])
            .map((e) => RolePermission.fromJson(e as Map<String, dynamic>))
            .toList(),
        auditLogs: (j['auditLogs'] as List<dynamic>? ?? [])
            .map((e) => AuditLog.fromJson(e as Map<String, dynamic>))
            .toList(),
        expenses: (j['expenses'] as List<dynamic>? ?? [])
            .map((e) => ExpenseRecord.fromJson(e as Map<String, dynamic>))
            .toList(),
        reconciliation:
            ShiftReconciliation.fromJson(j['reconciliation'] as Map<String, dynamic>),
        qrPasses: (j['qrPasses'] as List<dynamic>? ?? [])
            .map((e) => QrPassToken.fromJson(e as Map<String, dynamic>))
            .toList(),
        activeTransferArc: j['activeTransferArc'] != null
            ? TransferArc.fromJson(j['activeTransferArc'] as Map<String, dynamic>)
            : null,
      );
}
