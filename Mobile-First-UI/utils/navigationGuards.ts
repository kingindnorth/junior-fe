/**
 * Navigation Guards for Onboarding Flow
 * Requirement 11.6: Check step completion before allowing navigation
 * Redirect to current step if attempting to skip
 * 
 * Usage Example:
 * 
 * ```typescript
 * import { useOnboarding } from "@/context/OnboardingContext";
 * import { useNavigationGuard } from "@/utils/navigationGuards";
 * 
 * export default function MyScreen() {
 *   const onboardingContext = useOnboarding();
 *   
 *   // Add navigation guard to check if user should be on this screen
 *   useNavigationGuard("/my-screen", onboardingContext);
 *   
 *   // Rest of component...
 * }
 * ```
 * 
 * The navigation guard will automatically redirect users to the correct step
 * if they try to access a screen they haven't completed prerequisites for.
 */

import { useEffect } from "react";
import { router } from "expo-router";
import type { OnboardingState } from "@/context/OnboardingContext";

// Define the onboarding flow sequence
export const ONBOARDING_STEPS = [
  { path: "/", name: "Landing", requiresCompletion: false },
  { path: "/pincode", name: "Pincode", requiresCompletion: true },
  { path: "/journey", name: "Journey Selection", requiresCompletion: true },
  { path: "/booking", name: "Booking", requiresCompletion: false }, // Optional for agent journey
  { path: "/mobile-verify", name: "Mobile Verification", requiresCompletion: true },
  { path: "/email-verify", name: "Email Verification", requiresCompletion: true },
  { path: "/pan-verify", name: "PAN Verification", requiresCompletion: false }, // Optional
  { path: "/passport-verify", name: "Passport Verification", requiresCompletion: true },
  { path: "/financial-details", name: "Financial Details", requiresCompletion: true },
  { path: "/nominee-details", name: "Nominee Details", requiresCompletion: true },
  { path: "/booking", name: "Booking Options", requiresCompletion: true },
  { path: "/agent-verify", name: "Agent Verification", requiresCompletion: true },
  { path: "/address-confirm", name: "Address Confirmation", requiresCompletion: true },
  { path: "/kit-selection", name: "Kit Selection", requiresCompletion: true },
  { path: "/activation-progress", name: "Activation Progress", requiresCompletion: true },
  { path: "/success", name: "Success", requiresCompletion: false },
] as const;

/**
 * Check if a step is completed based on onboarding state
 */
export function isStepCompleted(path: string, state: OnboardingState): boolean {
  switch (path) {
    case "/":
      return true; // Landing page is always accessible
    
    case "/pincode":
      return !!state.pincodeResult;
    
    case "/journey":
      return !!state.selectedJourney;
    
    case "/booking":
      // Booking is completed if journey is selected and booking info exists
      return !!state.selectedJourney && !!state.booking;
    
    case "/mobile-verify":
      return state.isMobileVerified;
    
    case "/email-verify":
      return state.isEmailVerified;
    
    case "/pan-verify":
      // PAN is optional, so it's considered complete if verified or skipped
      return state.panVerified || state.isEmailVerified;
    
    case "/passport-verify":
      return state.isPassportVerified;
    
    case "/financial-details":
      return !!state.financialDetails;
    
    case "/nominee-details":
      return !!state.nomineeDetails;
    
    case "/agent-verify":
      return state.kycCompleted;
    
    case "/address-confirm":
      return !!state.permanentAddress && !!state.communicationAddress;
    
    case "/kit-selection":
      return !!state.selectedKit;
    
    case "/activation-progress":
      return state.activationStatus === "completed";
    
    case "/success":
      return state.activationStatus === "completed";
    
    default:
      return false;
  }
}

/**
 * Get the current step index based on completion status
 */
export function getCurrentStepIndex(state: OnboardingState): number {
  for (let i = 0; i < ONBOARDING_STEPS.length; i++) {
    const step = ONBOARDING_STEPS[i];
    if (!isStepCompleted(step.path, state)) {
      return i;
    }
  }
  // All steps completed
  return ONBOARDING_STEPS.length - 1;
}

/**
 * Get the current step path based on completion status
 */
export function getCurrentStepPath(state: OnboardingState): string {
  const currentIndex = getCurrentStepIndex(state);
  return ONBOARDING_STEPS[currentIndex].path;
}

/**
 * Check if navigation to a target path is allowed
 * Returns true if allowed, false if should be blocked
 */
export function canNavigateTo(targetPath: string, state: OnboardingState): boolean {
  // Find the target step index
  const targetIndex = ONBOARDING_STEPS.findIndex(step => step.path === targetPath);
  
  if (targetIndex === -1) {
    // Unknown path, allow navigation (might be a tab or other route)
    return true;
  }
  
  // Check if all previous required steps are completed
  for (let i = 0; i < targetIndex; i++) {
    const step = ONBOARDING_STEPS[i];
    if (step.requiresCompletion && !isStepCompleted(step.path, state)) {
      return false;
    }
  }
  
  return true;
}

/**
 * Navigate with guard check
 * If navigation is not allowed, redirects to current step
 */
export function guardedNavigate(targetPath: string, state: OnboardingState): void {
  if (canNavigateTo(targetPath, state)) {
    router.push(targetPath as any);
  } else {
    // Redirect to current incomplete step
    const currentPath = getCurrentStepPath(state);
    console.warn(`Navigation to ${targetPath} blocked. Redirecting to ${currentPath}`);
    router.replace(currentPath as any);
  }
}

/**
 * Hook to check navigation on screen mount
 * Redirects if user shouldn't be on this screen
 */
export function useNavigationGuard(currentPath: string, state: OnboardingState): void {
  useEffect(() => {
    // Check if user should be on this screen
    if (!canNavigateTo(currentPath, state)) {
      const correctPath = getCurrentStepPath(state);
      console.warn(`User shouldn't be on ${currentPath}. Redirecting to ${correctPath}`);
      router.replace(correctPath as any);
    }
  }, [currentPath, state]);
}
