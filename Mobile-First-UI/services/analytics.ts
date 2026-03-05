/**
 * Analytics Service
 * 
 * Provides event tracking functionality for the onboarding flow.
 * Tracks screen views, CTA clicks, verifications, and drop-offs.
 * 
 * Requirements: 12.1-12.6
 */

interface AnalyticsEvent {
  name: string;
  timestamp: number;
  payload?: Record<string, any>;
}

class AnalyticsService {
  private events: AnalyticsEvent[] = [];
  
  /**
   * Track a custom event with optional payload
   * @param name - Event name (e.g., "screen_viewed", "cta_clicked")
   * @param payload - Optional event data
   */
  trackEvent(name: string, payload?: Record<string, any>): void {
    const event: AnalyticsEvent = {
      name,
      timestamp: Date.now(),
      payload
    };
    
    this.events.push(event);
    
    // In development, log to console
    // In production, send to analytics backend
    if (__DEV__) {
      console.log('[Analytics]', event);
    } else {
      // Send to backend analytics service
      this.sendToBackend(event);
    }
  }
  
  /**
   * Send event to backend analytics service
   * @param event - Analytics event to send
   */
  private async sendToBackend(event: AnalyticsEvent): Promise<void> {
    // Mock implementation - replace with actual backend call in production
    try {
      await fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event)
      });
    } catch (error) {
      // Silently fail - don't disrupt user experience
      console.error('Analytics error:', error);
    }
  }
  
  /**
   * Get all tracked events (for testing/debugging)
   * @returns Array of all tracked events
   */
  getEvents(): AnalyticsEvent[] {
    return [...this.events];
  }
  
  /**
   * Clear all tracked events (for testing)
   */
  clearEvents(): void {
    this.events = [];
  }
}

// Singleton instance
export const analytics = new AnalyticsService();

/**
 * Track screen view event
 * @param screenName - Name of the screen being viewed
 * 
 * Validates: Requirements 12.2
 */
export const trackScreenView = (screenName: string): void => {
  analytics.trackEvent('screen_viewed', { screen: screenName });
};

/**
 * Track CTA button click event
 * @param buttonId - Identifier of the button clicked
 * @param screenName - Name of the screen where button was clicked
 * 
 * Validates: Requirements 12.3
 */
export const trackCTAClick = (buttonId: string, screenName: string): void => {
  analytics.trackEvent('cta_clicked', { button: buttonId, screen: screenName });
};

/**
 * Track successful verification event
 * @param verificationType - Type of verification (e.g., "passport_ocr", "agent_id", "e_reference")
 * 
 * Validates: Requirements 12.4
 */
export const trackVerificationSuccess = (verificationType: string): void => {
  analytics.trackEvent('verification_success', { type: verificationType });
};

/**
 * Track failed verification event
 * @param verificationType - Type of verification that failed
 * @param errorType - Type of error that occurred
 * 
 * Validates: Requirements 12.5
 */
export const trackVerificationFailure = (verificationType: string, errorType: string): void => {
  analytics.trackEvent('verification_failure', { type: verificationType, error: errorType });
};

/**
 * Track user drop-off event
 * @param stepId - Identifier of the step where user dropped off
 * @param stepName - Human-readable name of the step
 * 
 * Validates: Requirements 12.6
 */
export const trackDropOff = (stepId: string, stepName: string): void => {
  analytics.trackEvent('drop_off', { step: stepId, name: stepName });
};
