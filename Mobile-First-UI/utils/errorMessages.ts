/**
 * Error message mapping and handling utilities
 */

export type ErrorDisplayType = 'inline' | 'toast' | 'modal';

export interface UserFriendlyError {
  title: string;
  message: string;
  displayType: ErrorDisplayType;
  recoverable: boolean;
  action?: 'retry' | 'dismiss' | 'contact_support';
}

/**
 * Map API error codes to user-friendly error messages
 * 
 * @param error - The error object from API
 * @returns UserFriendlyError object with display information
 */
export function mapAPIError(error: any): UserFriendlyError {
  // Network errors
  if (error.message?.includes('network') || error.message?.includes('Network')) {
    return {
      title: 'Connection Issue',
      message: 'Please check your internet connection and try again.',
      displayType: 'toast',
      recoverable: true,
      action: 'retry',
    };
  }

  // Timeout errors
  if (error.message?.includes('timeout') || error.message?.includes('Timeout')) {
    return {
      title: 'Request Timeout',
      message: 'The request took too long. Please try again.',
      displayType: 'toast',
      recoverable: true,
      action: 'retry',
    };
  }

  // HTTP status code errors
  if (error.status) {
    switch (error.status) {
      case 400:
        return {
          title: 'Invalid Request',
          message: error.message || 'Please check your input and try again.',
          displayType: 'inline',
          recoverable: true,
          action: 'dismiss',
        };

      case 401:
        return {
          title: 'Authentication Required',
          message: 'Your session has expired. Please log in again.',
          displayType: 'modal',
          recoverable: false,
          action: 'dismiss',
        };

      case 403:
        return {
          title: 'Access Denied',
          message: 'You do not have permission to perform this action.',
          displayType: 'modal',
          recoverable: false,
          action: 'dismiss',
        };

      case 404:
        return {
          title: 'Not Found',
          message: 'The requested resource could not be found.',
          displayType: 'toast',
          recoverable: false,
          action: 'dismiss',
        };

      case 409:
        return {
          title: 'Conflict',
          message: error.message || 'This action conflicts with existing data.',
          displayType: 'inline',
          recoverable: true,
          action: 'dismiss',
        };

      case 422:
        return {
          title: 'Validation Error',
          message: error.message || 'Please check your input and try again.',
          displayType: 'inline',
          recoverable: true,
          action: 'dismiss',
        };

      case 429:
        return {
          title: 'Too Many Requests',
          message: 'Please wait a moment before trying again.',
          displayType: 'toast',
          recoverable: true,
          action: 'retry',
        };

      case 500:
      case 502:
      case 503:
      case 504:
        return {
          title: 'Server Error',
          message: 'Something went wrong on our end. Please try again later.',
          displayType: 'toast',
          recoverable: true,
          action: 'retry',
        };

      default:
        return {
          title: 'Error',
          message: error.message || 'An unexpected error occurred.',
          displayType: 'toast',
          recoverable: true,
          action: 'retry',
        };
    }
  }

  // Domain-specific errors
  if (error.type) {
    switch (error.type) {
      case 'file_size':
        return {
          title: 'File Too Large',
          message: error.message || 'Please upload a file smaller than 5MB.',
          displayType: 'inline',
          recoverable: true,
          action: 'dismiss',
        };

      case 'unreadable':
        return {
          title: 'Document Unreadable',
          message: 'We could not read the document. Please ensure the image is clear and try again.',
          displayType: 'inline',
          recoverable: true,
          action: 'retry',
        };

      case 'name_mismatch':
        return {
          title: 'Name Mismatch',
          message: error.message || 'The name on the document does not match your records.',
          displayType: 'inline',
          recoverable: false,
          action: 'contact_support',
        };

      case 'dob_mismatch':
        return {
          title: 'Date of Birth Mismatch',
          message: error.message || 'The date of birth does not match your records.',
          displayType: 'inline',
          recoverable: false,
          action: 'contact_support',
        };

      case 'parent_name_invalid':
        return {
          title: 'Parent Name Invalid',
          message: 'Please ensure the parent name is clearly visible on the document.',
          displayType: 'inline',
          recoverable: true,
          action: 'retry',
        };

      case 'invalid_agent':
        return {
          title: 'Invalid Agent ID',
          message: 'The agent ID could not be verified. Please check and try again.',
          displayType: 'inline',
          recoverable: true,
          action: 'dismiss',
        };

      case 'invalid_reference':
        return {
          title: 'Invalid E-Reference',
          message: 'The E-Reference number could not be validated. Please check and try again.',
          displayType: 'inline',
          recoverable: true,
          action: 'dismiss',
        };

      case 'already_exists':
        return {
          title: 'Account Already Exists',
          message: 'An account with this Aadhaar is already registered.',
          displayType: 'modal',
          recoverable: false,
          action: 'contact_support',
        };

      default:
        break;
    }
  }

  // Generic fallback
  return {
    title: 'Error',
    message: error.message || 'An unexpected error occurred. Please try again.',
    displayType: 'toast',
    recoverable: true,
    action: 'retry',
  };
}

/**
 * Get a user-friendly error message for display
 * 
 * @param error - The error object
 * @returns Formatted error message string
 */
export function getErrorMessage(error: any): string {
  const friendlyError = mapAPIError(error);
  return friendlyError.message;
}

/**
 * Get error title for display
 * 
 * @param error - The error object
 * @returns Error title string
 */
export function getErrorTitle(error: any): string {
  const friendlyError = mapAPIError(error);
  return friendlyError.title;
}

/**
 * Check if an error is recoverable (user can retry)
 * 
 * @param error - The error object
 * @returns true if recoverable, false otherwise
 */
export function isRecoverableError(error: any): boolean {
  const friendlyError = mapAPIError(error);
  return friendlyError.recoverable;
}

/**
 * Get the recommended display type for an error
 * 
 * @param error - The error object
 * @returns Display type (inline, toast, or modal)
 */
export function getErrorDisplayType(error: any): ErrorDisplayType {
  const friendlyError = mapAPIError(error);
  return friendlyError.displayType;
}
