import { randomDelay, delay, randomSuccess } from "./utils";
import type {
  PincodeResult,
  OTPVerificationResult,
  PANVerificationPayload,
  PANVerificationResult,
  TimeSlot,
  BookingResult,
  PassportData,
  FinancialDetails,
  NomineeDetails,
  AgentVerificationResult,
  ERefValidationResult,
  Address,
  ActivationStatus,
  AccountSummary,
} from "../api";

const MOCK_BRANCHES = [
  {
    id: "b1",
    name: "abc Bank - Andheri West",
    address: "Shop No. 3, Sun Mansion, Andheri West, Mumbai - 400058",
    distance: "1.2 km",
    timings: "Mon–Sat, 10am–4pm",
  },
  {
    id: "b2",
    name: "abc Bank - Bandra",
    address: "Ground Floor, Mehta Tower, Bandra West, Mumbai - 400050",
    distance: "3.5 km",
    timings: "Mon–Sat, 10am–4pm",
  },
  {
    id: "b3",
    name: "abc Bank - Santacruz",
    address: "Plot 7, Nehru Road, Santacruz East, Mumbai - 400055",
    distance: "5.1 km",
    timings: "Mon–Fri, 9:30am–3:30pm",
  },
];

const AVAILABLE_SLOTS: TimeSlot[] = [
  { id: "s1", time: "10:00 AM", available: true, slots: 3 },
  { id: "s2", time: "11:00 AM", available: false, slots: 0 },
  { id: "s3", time: "12:00 PM", available: true, slots: 1 },
  { id: "s4", time: "2:00 PM", available: true, slots: 5 },
  { id: "s5", time: "3:00 PM", available: true, slots: 2 },
  { id: "s6", time: "4:00 PM", available: false, slots: 0 },
  { id: "s7", time: "5:00 PM", available: true, slots: 4 },
];

const SERVICEABLE_PINCODES = [
  "400001", "400002", "400003", "400004", "400005",
  "400006", "400007", "400008", "400009", "400010",
  "400050", "400051", "400052", "400053", "400054",
  "400055", "400056", "400057", "400058", "400059",
  "110001", "110011", "110021", "110031", "110041",
  "560001", "560002", "560003", "560004", "560005",
];

const MOCK_OTP = "123456";

export const checkPincode = async (pincode: string): Promise<PincodeResult> => {
  await randomDelay();
  const available = SERVICEABLE_PINCODES.includes(pincode);
  return {
    available,
    message: available
      ? "Great news! Our service is available in your area."
      : "We don't service this pincode yet.",
    branches: available ? undefined : MOCK_BRANCHES,
  };
};

export const sendMobileOTP = async (
  _mobile: string
): Promise<OTPVerificationResult> => {
  await randomDelay();
  return { success: true, message: `OTP sent to your mobile number` };
};

export const verifyMobileOTP = async (
  _mobile: string,
  otp: string
): Promise<OTPVerificationResult> => {
  await randomDelay();
  if (otp === MOCK_OTP) {
    return { success: true, message: "Mobile number verified successfully" };
  }
  return { success: false, message: "Invalid OTP. Please try again." };
};

export const sendEmailOTP = async (
  _email: string
): Promise<OTPVerificationResult> => {
  await randomDelay();
  return { success: true, message: "OTP sent to your email address" };
};

export const verifyEmailOTP = async (
  _email: string,
  otp: string
): Promise<OTPVerificationResult> => {
  await randomDelay();
  if (otp === MOCK_OTP) {
    return { success: true, message: "Email verified successfully" };
  }
  return { success: false, message: "Invalid OTP. Please try again." };
};

export const verifyPAN = async (
  payload: PANVerificationPayload
): Promise<PANVerificationResult> => {
  await randomDelay();

  if (payload.pan === "AAAPZ9999Z") {
    return {
      success: false,
      error: "already_exists",
      message: "This PAN is already registered with another account.",
    };
  }

  const dob = new Date(payload.dob);
  const today = new Date();
  const age = today.getFullYear() - dob.getFullYear();
  if (age < 14 || age > 18) {
    return {
      success: false,
      error: "age_error",
      message: "Account holder must be between 14 and 18 years old.",
    };
  }

  return {
    success: true,
    verifiedName: payload.fullName.toUpperCase(),
    message: "PAN verified successfully",
  };
};

export const getAvailableSlots = async (
  _date: string
): Promise<TimeSlot[]> => {
  await randomDelay();
  return AVAILABLE_SLOTS;
};

export const bookSlot = async (
  _date: string,
  _slotId: string
): Promise<BookingResult> => {
  await randomDelay();
  return {
    success: true,
    bookingId: `BK${Date.now()}`,
    message: "Appointment booked successfully!",
  };
};

export const getMockParentEmail = (): string => "parent@example.com";

// Extended onboarding flow mock handlers

// 5.1: Passport OCR extraction
export const extractPassportData = async (
  _frontImage: string,
  _backImage: string
): Promise<PassportData> => {
  // Simulate OCR processing with realistic delay
  await delay(1500 + Math.random() * 1000); // 1.5-2.5s delay

  // Simulate occasional OCR failures (15% failure rate)
  if (!randomSuccess(0.85)) {
    throw new Error("OCR_UNREADABLE");
  }

  // Return mock extracted passport data
  return {
    name: "Arjun Kumar",
    dob: "2008-05-15", // 16 years old (valid age range)
    passportNumber: "M1234567",
    expiryDate: "2028-05-15",
    parentName: "Rajesh Kumar",
    address: "123 MG Road, Bangalore, Karnataka 560001",
  };
};

// 5.2: Parent financial profile
export const getParentFinancialProfile = async (): Promise<FinancialDetails> => {
  await delay(800);

  return {
    annualIncome: "10_to_25",
    occupation: "Software Engineer",
    employerName: "Tech Corp India",
  };
};

// 5.3: Nominee details
export const getNomineeDetails = async (): Promise<NomineeDetails> => {
  await delay(600);

  return {
    isJuniorNominee: false,
    name: "Priya Kumar",
    relationship: "parent",
    dob: "1985-03-20",
    address: "123 MG Road, Bangalore, Karnataka 560001",
    contact: "+91 9876543210",
  };
};

// 5.4: Agent ID verification
export const verifyAgentId = async (
  agentId: string
): Promise<AgentVerificationResult> => {
  await delay(1000);

  // Test agent IDs for validation
  if (agentId === "AG12345" || agentId === "AG99999") {
    return { valid: true, agentName: "Suresh Patel" };
  }

  return { valid: false, agentName: "" };
};

// 5.4: E-Reference validation
export const validateEReference = async (
  eReference: string,
  _juniorData: { name: string; dob: string }
): Promise<ERefValidationResult> => {
  await delay(1200 + Math.random() * 600); // 1.2-1.8s delay

  // Test E-Reference numbers for different error scenarios
  if (eReference === "ER999999") {
    return {
      success: false,
      error: "already_exists",
      message: "This Aadhaar is already linked to another account",
    };
  }

  if (eReference === "ER888888") {
    return {
      success: false,
      error: "dob_mismatch",
      message: "Date of birth does not match Aadhaar records",
    };
  }

  if (eReference === "ER777777") {
    return {
      success: false,
      error: "name_mismatch",
      message: "Name does not match Aadhaar records",
    };
  }

  // Success case for any other E-Reference
  return {
    success: true,
    message: "E-Reference validated successfully",
  };
};

// 5.5: Aadhaar address retrieval
export const getAadhaarAddress = async (
  _eReference: string
): Promise<Address> => {
  await delay(700);

  return {
    line1: "123 MG Road",
    line2: "Koramangala",
    city: "Bangalore",
    state: "Karnataka",
    pincode: "560001",
    country: "India",
  };
};

// 5.6: Activation status polling
let activationStep = 0;
export const pollActivationStatus = async (): Promise<ActivationStatus> => {
  await delay(2000);

  activationStep++;

  // Simulate progressive status updates
  if (activationStep <= 2) return "processing";
  if (activationStep <= 4) return "under_review";
  if (activationStep <= 6) {
    // Reset for next test cycle
    activationStep = 0;
    return "completed";
  }

  // Fallback (shouldn't reach here)
  activationStep = 0;
  return "completed";
};

// 5.7: Account summary
export const getAccountSummary = async (): Promise<AccountSummary> => {
  await delay(500);

  return {
    accountNumber: "1234567890123456",
    ifscCode: "abc0001234",
    accountType: "abc Junior Savings",
    activationDate: new Date().toISOString(),
    branchName: "Bangalore Main Branch",
  };
};
