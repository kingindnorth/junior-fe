import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { useOnboarding } from '@/context/OnboardingContext';

/**
 * SessionTimeoutModal displays a notification when the user's session has timed out
 * after 15 minutes of inactivity (Requirement 11.4)
 */
export function SessionTimeoutModal() {
  const { sessionTimedOut, dismissSessionTimeout } = useOnboarding();

  return (
    <Modal
      visible={sessionTimedOut}
      title="Session Timeout"
      message="Your session has timed out due to inactivity. Your progress has been saved and you can continue from where you left off."
      primaryAction={{
        label: 'Continue',
        onPress: dismissSessionTimeout,
      }}
      onClose={dismissSessionTimeout}
      showCloseButton={false}
      testID="session-timeout-modal"
    />
  );
}
