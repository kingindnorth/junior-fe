import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { PincodeResult, TimeSlot } from "@/services/api";
import { 
  canNavigateTo as checkCanNavigateTo, 
  getCurrentStepPath as getStepPath 
} from "@/utils/navigationGuards";

const STORAGE_KEY = "abc_junior_onboarding";
const SESSION_TIMEOUT_KEY = "abc_junior_session_timeout";
const SESSION_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes

export type JourneyType = "agent" | "digital" | null;

export interface BookingInfo {
  date: string;
  slot: TimeSlot | null;
  bookingId?: string;
}

// Passport verification types
export interface PassportData {
  name: string;
  dob: string; // ISO format
  passportNumber: string;
  expiryDate: string; // ISO format
  parentName: string;
  address: string;
}

// Financial details types
export type IncomeRange = 
  | 'below_2_5'
  | '2_5_to_5'
  | '5_to_10'
  | '10_to_25'
  | '25_to_50'
  | 'above_50';

export interface FinancialDetails {
  annualIncome: IncomeRange;
  occupation?: string;
  employerName?: string;
}

// Nominee details types
export type Relationship = 
  | 'parent'
  | 'sibling'
  | 'grandparent'
  | 'guardian'
  | 'other';

export interface NomineeDetails {
  isJuniorNominee: boolean;
  name: string;
  relationship: Relationship;
  dob: string; // ISO format
  address: string;
  contact: string;
}

// Booking option types
export interface BookingOption {
  type: 'agent' | 'scheduled';
  scheduledDate?: string; // ISO format
  scheduledSlot?: TimeSlot;
  visitAddress?: string;
}

// Address types
export interface Address {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

// Kit selection types
export type KitType = 'instant' | 'personalized';

// Activation status types
export type ActivationStatus = 
  | 'submitted'
  | 'processing'
  | 'under_review'
  | 'completed'
  | 'failed';

// Account summary types
export interface AccountSummary {
  accountNumber: string;
  ifscCode: string;
  accountType: string;
  activationDate: string;
  branchName: string;
}

export interface OnboardingState {
  pincodeValue: string;
  pincodeResult: PincodeResult | null;
  selectedJourney: JourneyType;
  booking: BookingInfo | null;
  juniorMobile: string;
  juniorEmail: string;
  isMobileVerified: boolean;
  isEmailVerified: boolean;
  panVerified: boolean;
  panVerifiedName: string;
  parentEmail: string;
  
  // Extended state fields for new onboarding flow
  // Passport verification (Requirements 1.1-1.12)
  passportData: PassportData | null;
  isPassportVerified: boolean;
  
  // Financial details (Requirements 2.1-2.5)
  financialDetails: FinancialDetails | null;
  
  // Nominee details (Requirements 3.1-3.6)
  nomineeDetails: NomineeDetails | null;
  
  // Booking and agent verification (Requirements 4.1-5.9)
  bookingOption: BookingOption | null;
  agentId: string;
  agentVerified: boolean;
  eReference: string;
  kycCompleted: boolean;
  
  // Address (Requirements 6.1-6.7)
  permanentAddress: Address | null;
  communicationAddress: Address | null;
  
  // Kit selection and activation (Requirements 7.1-9.6)
  selectedKit: KitType | null;
  activationStatus: ActivationStatus;
  accountSummary: AccountSummary | null;
}

const DEFAULT_STATE: OnboardingState = {
  pincodeValue: "",
  pincodeResult: null,
  selectedJourney: null,
  booking: null,
  juniorMobile: "",
  juniorEmail: "",
  isMobileVerified: false,
  isEmailVerified: false,
  panVerified: false,
  panVerifiedName: "",
  parentEmail: "parent@example.com",
  
  // Extended state defaults
  passportData: null,
  isPassportVerified: false,
  financialDetails: null,
  nomineeDetails: null,
  bookingOption: null,
  agentId: "",
  agentVerified: false,
  eReference: "",
  kycCompleted: false,
  permanentAddress: null,
  communicationAddress: null,
  selectedKit: null,
  activationStatus: 'submitted',
  accountSummary: null,
};

interface OnboardingContextValue extends OnboardingState {
  setPincodeValue: (v: string) => void;
  setPincodeResult: (r: PincodeResult | null) => void;
  setSelectedJourney: (j: JourneyType) => void;
  setBooking: (b: BookingInfo | null) => void;
  setJuniorMobile: (m: string) => void;
  setJuniorEmail: (e: string) => void;
  setMobileVerified: (v: boolean) => void;
  setEmailVerified: (v: boolean) => void;
  setPanVerified: (v: boolean, name?: string) => void;
  
  // Extended setter methods
  // Passport verification (Requirements 1.1-1.12)
  setPassportData: (data: PassportData | null) => void;
  setPassportVerified: (verified: boolean) => void;
  
  // Financial details (Requirements 2.1-2.5)
  setFinancialDetails: (details: FinancialDetails | null) => void;
  
  // Nominee details (Requirements 3.1-3.6)
  setNomineeDetails: (details: NomineeDetails | null) => void;
  
  // Booking and agent verification (Requirements 4.1-5.9)
  setBookingOption: (option: BookingOption | null) => void;
  setAgentId: (id: string) => void;
  setAgentVerified: (verified: boolean) => void;
  setEReference: (ref: string) => void;
  setKycCompleted: (completed: boolean) => void;
  
  // Address (Requirements 6.1-6.7)
  setPermanentAddress: (address: Address | null) => void;
  setCommunicationAddress: (address: Address | null) => void;
  
  // Kit selection and activation (Requirements 7.1-9.6)
  setSelectedKit: (kit: KitType | null) => void;
  setActivationStatus: (status: ActivationStatus) => void;
  setAccountSummary: (summary: AccountSummary | null) => void;
  
  // Session management (Requirement 11.4)
  sessionTimedOut: boolean;
  dismissSessionTimeout: () => void;
  
  // Sensitive data cleanup (Requirement 11.5)
  clearSensitiveData: () => void;
  
  // Navigation guards (Requirement 11.6)
  canNavigateTo: (targetPath: string) => boolean;
  getCurrentStepPath: () => string;
  
  reset: () => void;
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<OnboardingState>(DEFAULT_STATE);
  const [loaded, setLoaded] = useState(false);
  const [sessionTimedOut, setSessionTimedOut] = useState(false);

  // Load state from AsyncStorage on mount (Requirement 11.2)
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          try {
            const saved = JSON.parse(raw) as Partial<OnboardingState>;
            setState((prev) => ({ ...prev, ...saved }));
          } catch {}
        }
      })
      .finally(() => setLoaded(true));
  }, []);

  // Debounced persistence to AsyncStorage (Requirement 11.1)
  useEffect(() => {
    if (!loaded) return;
    
    // Debounce AsyncStorage writes by 300ms to avoid excessive I/O
    const timeoutId = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
    }, 300);
    
    return () => clearTimeout(timeoutId);
  }, [state, loaded]);

  // Session timeout handling (Requirement 11.4)
  useEffect(() => {
    if (!loaded) return;
    
    let timeoutId: NodeJS.Timeout;
    
    const resetTimeout = () => {
      if (timeoutId) clearTimeout(timeoutId);
      
      // Set new timeout for 15 minutes
      timeoutId = setTimeout(() => {
        setSessionTimedOut(true);
      }, SESSION_TIMEOUT_MS);
      
      // Store timeout timestamp
      AsyncStorage.setItem(
        SESSION_TIMEOUT_KEY,
        Date.now().toString()
      ).catch(() => {});
    };
    
    // Check if session already timed out on mount
    AsyncStorage.getItem(SESSION_TIMEOUT_KEY)
      .then((timestamp) => {
        if (timestamp) {
          const elapsed = Date.now() - parseInt(timestamp, 10);
          if (elapsed >= SESSION_TIMEOUT_MS) {
            setSessionTimedOut(true);
          } else {
            // Set timeout for remaining time
            const remaining = SESSION_TIMEOUT_MS - elapsed;
            timeoutId = setTimeout(() => {
              setSessionTimedOut(true);
            }, remaining);
          }
        } else {
          resetTimeout();
        }
      })
      .catch(() => {
        resetTimeout();
      });
    
    // Reset timeout on any state change (user activity)
    resetTimeout();
    
    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [state, loaded]);

  const update = (patch: Partial<OnboardingState>) =>
    setState((prev) => ({ ...prev, ...patch }));

  const value = useMemo<OnboardingContextValue>(
    () => ({
      ...state,
      setPincodeValue: (v) => update({ pincodeValue: v }),
      setPincodeResult: (r) => update({ pincodeResult: r }),
      setSelectedJourney: (j) => update({ selectedJourney: j }),
      setBooking: (b) => update({ booking: b }),
      setJuniorMobile: (m) => update({ juniorMobile: m }),
      setJuniorEmail: (e) => update({ juniorEmail: e }),
      setMobileVerified: (v) => update({ isMobileVerified: v }),
      setEmailVerified: (v) => update({ isEmailVerified: v }),
      setPanVerified: (v, name = "") =>
        update({ panVerified: v, panVerifiedName: name }),
      
      // Extended setter methods
      // Passport verification (Requirements 1.1-1.12)
      setPassportData: (data) => update({ passportData: data }),
      setPassportVerified: (verified) => update({ isPassportVerified: verified }),
      
      // Financial details (Requirements 2.1-2.5)
      setFinancialDetails: (details) => update({ financialDetails: details }),
      
      // Nominee details (Requirements 3.1-3.6)
      setNomineeDetails: (details) => update({ nomineeDetails: details }),
      
      // Booking and agent verification (Requirements 4.1-5.9)
      setBookingOption: (option) => update({ bookingOption: option }),
      setAgentId: (id) => update({ agentId: id }),
      setAgentVerified: (verified) => update({ agentVerified: verified }),
      setEReference: (ref) => update({ eReference: ref }),
      setKycCompleted: (completed) => update({ kycCompleted: completed }),
      
      // Address (Requirements 6.1-6.7)
      setPermanentAddress: (address) => update({ permanentAddress: address }),
      setCommunicationAddress: (address) => update({ communicationAddress: address }),
      
      // Kit selection and activation (Requirements 7.1-9.6)
      setSelectedKit: (kit) => update({ selectedKit: kit }),
      setActivationStatus: (status) => update({ activationStatus: status }),
      setAccountSummary: (summary) => update({ accountSummary: summary }),
      
      // Session management (Requirement 11.4)
      sessionTimedOut,
      dismissSessionTimeout: () => setSessionTimedOut(false),
      
      // Sensitive data cleanup (Requirement 11.5)
      clearSensitiveData: () => {
        // Clear sensitive data fields: Aadhaar E-Reference and PAN details
        update({
          eReference: '',
          panVerified: false,
          panVerifiedName: '',
        });
        
        // Persist the updated state immediately
        const updatedState = {
          ...state,
          eReference: '',
          panVerified: false,
          panVerifiedName: '',
        };
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedState)).catch(() => {});
      },
      
      // Navigation guards (Requirement 11.6)
      canNavigateTo: (targetPath: string) => {
        return checkCanNavigateTo(targetPath, state);
      },
      
      getCurrentStepPath: () => {
        return getStepPath(state);
      },
      
      reset: () => {
        setState(DEFAULT_STATE);
        AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
        AsyncStorage.removeItem(SESSION_TIMEOUT_KEY).catch(() => {});
      },
    }),
    [state, sessionTimedOut]
  );

  if (!loaded) return null;

  return (
    <OnboardingContext.Provider value={value}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error("useOnboarding must be used within OnboardingProvider");
  return ctx;
}
