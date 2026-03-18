import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface FinancialSummary {
    monthlyRevenueEstimate: bigint;
    cancelledAppointments: bigint;
    confirmedAppointments: bigint;
    totalPremiumSubscribers: bigint;
    completedAppointments: bigint;
    pendingAppointments: bigint;
    totalAppointments: bigint;
}
export interface Appointment {
    id: string;
    status: AppointmentStatus;
    doctorId: Principal;
    patientId: Principal;
    createdAt: bigint;
    updatedAt: bigint;
    dateTime: string;
    reason: string;
}
export interface TransformationOutput {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export interface DoctorProfile {
    bio?: string;
    yearsOfExperience?: bigint;
    clinicAddress?: string;
    name: string;
    email: string;
    specialty: DoctorSpecialty;
    availability: AvailabilityStatus;
    licenseNumber: string;
    phoneNumber: string;
}
export interface http_header {
    value: string;
    name: string;
}
export interface http_request_result {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export interface InventoryItem {
    id: string;
    name: string;
    createdAt: bigint;
    unit: string;
    updatedAt: bigint;
    quantity: bigint;
    category: string;
    reorderLevel: bigint;
}
export interface ShoppingItem {
    productName: string;
    currency: string;
    quantity: bigint;
    priceInCents: bigint;
    productDescription: string;
}
export interface PatientReview {
    id: string;
    doctorId: Principal;
    patientId: Principal;
    createdAt: bigint;
    comment: string;
    rating: bigint;
}
export interface TransformationInput {
    context: Uint8Array;
    response: http_request_result;
}
export interface PatientProfile {
    insuranceProvider?: string;
    dateOfBirth: string;
    name: string;
    subscriptionTier: SubscriptionTier;
    emergencyContact?: string;
    email: string;
    medicalHistory?: string;
    address?: string;
    gender: string;
    phoneNumber: string;
}
export type StripeSessionStatus = {
    __kind__: "completed";
    completed: {
        userPrincipal?: string;
        response: string;
    };
} | {
    __kind__: "failed";
    failed: {
        error: string;
    };
};
export interface StripeConfiguration {
    allowedCountries: Array<string>;
    secretKey: string;
}
export interface MedicalReport {
    id: string;
    doctorId: Principal;
    title: string;
    content: string;
    prescription: string;
    dateCreated: bigint;
    patientId: Principal;
    isPremium: boolean;
    diagnosis: string;
    appointmentId: string;
}
export interface DoctorEntry {
    id: Principal;
    profile: DoctorProfile;
}
export interface UserProfile {
    userType: Variant_patient_admin_doctor;
    name: string;
}
export enum AppointmentStatus {
    cancelled = "cancelled",
    pending = "pending",
    completed = "completed",
    confirmed = "confirmed"
}
export enum AvailabilityStatus {
    busy = "busy",
    available = "available",
    unavailable = "unavailable"
}
export enum DoctorSpecialty {
    cardiology = "cardiology",
    general = "general",
    dermatology = "dermatology",
    neurology = "neurology"
}
export enum SubscriptionTier {
    premium = "premium",
    free = "free"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export enum Variant_patient_admin_doctor {
    patient = "patient",
    admin = "admin",
    doctor = "doctor"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    bookAppointment(doctorId: Principal, dateTime: string, reason: string): Promise<string>;
    cancelAppointment(appointmentId: string): Promise<void>;
    completeAppointment(appointmentId: string): Promise<void>;
    confirmAppointment(appointmentId: string): Promise<void>;
    createCheckoutSession(items: Array<ShoppingItem>, successUrl: string, cancelUrl: string): Promise<string>;
    createInventoryItem(item: InventoryItem): Promise<void>;
    createMedicalReport(appointmentId: string, title: string, content: string, diagnosis: string, prescription: string): Promise<string>;
    deleteInventoryItem(itemId: string): Promise<void>;
    getAllAppointments(): Promise<Array<Appointment>>;
    getAllDoctors(): Promise<Array<DoctorProfile>>;
    getAllInventory(): Promise<Array<InventoryItem>>;
    getAllPatients(): Promise<Array<PatientProfile>>;
    getAppointment(appointmentId: string): Promise<Appointment>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getDoctorDirectory(): Promise<Array<DoctorEntry>>;
    getDoctorProfile(doctorId: Principal): Promise<DoctorProfile>;
    getDoctorReviews(doctorId: Principal): Promise<Array<PatientReview>>;
    getFinancialSummary(): Promise<FinancialSummary>;
    getInventoryItem(itemId: string): Promise<InventoryItem>;
    getMedicalReport(reportId: string): Promise<MedicalReport>;
    getMyAppointments(): Promise<Array<Appointment>>;
    getMyMedicalReports(): Promise<Array<MedicalReport>>;
    getMyPatients(): Promise<Array<PatientProfile>>;
    getPatientProfile(patientId: Principal): Promise<PatientProfile>;
    getStripeSessionStatus(sessionId: string): Promise<StripeSessionStatus>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    isStripeConfigured(): Promise<boolean>;
    registerDoctor(profile: DoctorProfile): Promise<void>;
    registerPatient(profile: PatientProfile): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    seedSampleDoctors(): Promise<void>;
    setStripeConfiguration(config: StripeConfiguration): Promise<void>;
    submitReview(doctorId: Principal, rating: bigint, comment: string): Promise<void>;
    transform(input: TransformationInput): Promise<TransformationOutput>;
    updateDoctorAvailability(status: AvailabilityStatus): Promise<void>;
    updateDoctorProfile(profile: DoctorProfile): Promise<void>;
    updateInventoryItem(item: InventoryItem): Promise<void>;
    upgradeToPremiumSession(paymentSessionId: string): Promise<void>;
}
