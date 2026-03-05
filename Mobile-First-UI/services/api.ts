import * as handlers from "./mocks/handlers";

export interface Branch {
  id: string;
  name: string;
  address: string;
  distance: string;
  timings: string;
}

export interface PincodeResult {
  available: boolean;
  message: string;
  branches?: Branch[];
}

export interface OTPVerificationResult {
  success: boolean;
  message: string;
}

export interface PANVerificationPayload {
  pan: string;
  dob: string;
  fullName: string;
}

export interface PANVerificationResult {
  success: boolean;
  verifiedName?: string;
  error?: "age_error" | "already_exists" | "generic_failure";
  message: string;
}

export interface TimeSlot {
  id: string;
  time: string;
  available: boolean;
  slots: number;
}

export interface BookingResult {
  success: boolean;
  bookingId?: string;
  message: string;
}

export const checkPincode = (pincode: string): Promise<PincodeResult> =>
  handlers.checkPincode(pincode);

export const sendMobileOTP = (mobile: string): Promise<OTPVerificationResult> =>
  handlers.sendMobileOTP(mobile);

export const verifyMobileOTP = (
  mobile: string,
  otp: string
): Promise<OTPVerificationResult> => handlers.verifyMobileOTP(mobile, otp);

export const sendEmailOTP = (email: string): Promise<OTPVerificationResult> =>
  handlers.sendEmailOTP(email);

export const verifyEmailOTP = (
  email: string,
  otp: string
): Promise<OTPVerificationResult> => handlers.verifyEmailOTP(email, otp);

export const verifyPAN = (
  payload: PANVerificationPayload
): Promise<PANVerificationResult> => handlers.verifyPAN(payload);

export const getAvailableSlots = (date: string): Promise<TimeSlot[]> =>
  handlers.getAvailableSlots(date);

export const bookSlot = (
  date: string,
  slotId: string
): Promise<BookingResult> => handlers.bookSlot(date, slotId);

export const getMockParentEmail = (): string => handlers.getMockParentEmail();

// Extended onboarding flow types
export interface PassportData {
  name: string;
  dob: string; // ISO format
  passportNumber: string;
  expiryDate: string; // ISO format
  parentName: string;
  address: string;
}

export interface FinancialDetails {
  annualIncome: IncomeRange;
  occupation?: string;
  employerName?: string;
}

export type IncomeRange =
  | "below_2_5"
  | "2_5_to_5"
  | "5_to_10"
  | "10_to_25"
  | "25_to_50"
  | "above_50";

export interface NomineeDetails {
  isJuniorNominee: boolean;
  name: string;
  relationship: Relationship;
  dob: string; // ISO format
  address: string;
  contact: string;
}

export type Relationship =
  | "parent"
  | "sibling"
  | "grandparent"
  | "guardian"
  | "other";

export interface AgentVerificationResult {
  valid: boolean;
  agentName: string;
}

export interface ERefValidationResult {
  success: boolean;
  error?: "dob_mismatch" | "name_mismatch" | "already_exists" | "invalid_reference";
  message: string;
}

export interface Address {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

export type ActivationStatus =
  | "submitted"
  | "processing"
  | "under_review"
  | "completed"
  | "failed";

export interface AccountSummary {
  accountNumber: string;
  ifscCode: string;
  accountType: string;
  activationDate: string;
  branchName: string;
}

// Extended onboarding flow API functions
export const extractPassportData = (
  frontImage: string,
  backImage: string
): Promise<PassportData> => handlers.extractPassportData(frontImage, backImage);

export const getParentFinancialProfile = (): Promise<FinancialDetails> =>
  handlers.getParentFinancialProfile();

export const getNomineeDetails = (): Promise<NomineeDetails> =>
  handlers.getNomineeDetails();

export const verifyAgentId = (agentId: string): Promise<AgentVerificationResult> =>
  handlers.verifyAgentId(agentId);

export const validateEReference = (
  eReference: string,
  juniorData: { name: string; dob: string }
): Promise<ERefValidationResult> =>
  handlers.validateEReference(eReference, juniorData);

export const getAadhaarAddress = (eReference: string): Promise<Address> =>
  handlers.getAadhaarAddress(eReference);

export const pollActivationStatus = (): Promise<ActivationStatus> =>
  handlers.pollActivationStatus();

export const getAccountSummary = (): Promise<AccountSummary> =>
  handlers.getAccountSummary();
