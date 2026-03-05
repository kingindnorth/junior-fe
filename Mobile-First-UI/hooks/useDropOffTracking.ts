/**
 * Drop-off Tracking Hook
 * 
 * Tracks when users abandon a step without completing it.
 * Uses React's useEffect cleanup to detect navigation away from a screen.
 * 
 * Requirement: 12.6
 */

import { useEffect, useRef } from "react";
import { trackDropOff } from "@/services/analytics";

interface UseDropOffTrackingOptions {
  stepId: string;
  stepName: string;
  isCompleted: boolean;
}

/**
 * Hook to track user drop-off from onboarding steps
 * 
 * @param stepId - Unique identifier for the step (e.g., "passport_verify")
 * @param stepName - Human-readable name of the step (e.g., "Passport Verification")
 * @param isCompleted - Whether the user completed the step before leaving
 * 
 * @example
 * ```tsx
 * const [completed, setCompleted] = useState(false);
 * useDropOffTracking({
 *   stepId: "passport_verify",
 *   stepName: "Passport Verification",
 *   isCompleted: completed
 * });
 * ```
 */
export function useDropOffTracking({
  stepId,
  stepName,
  isCompleted,
}: UseDropOffTrackingOptions): void {
  const completedRef = useRef(isCompleted);

  // Update ref when completion status changes
  useEffect(() => {
    completedRef.current = isCompleted;
  }, [isCompleted]);

  // Track drop-off on unmount if not completed
  useEffect(() => {
    return () => {
      // Only track drop-off if the step was not completed
      if (!completedRef.current) {
        trackDropOff(stepId, stepName);
      }
    };
  }, [stepId, stepName]);
}
