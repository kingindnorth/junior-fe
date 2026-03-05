/**
 * Error prioritization utilities for handling multiple simultaneous errors
 */

import { mapAPIError, UserFriendlyError } from './errorMessages';

export enum ErrorPriority {
  CRITICAL = 1,    // Authentication, authorization, account conflicts
  HIGH = 2,        // Validation errors, data mismatches
  MEDIUM = 3,      // Server errors, network issues
  LOW = 4,         // Transient errors, warnings
}

/**
 * Get the priority level of an error
 * 
 * @param error - The error object
 * @returns ErrorPriority level
 */
export function getErrorPriority(error: any): ErrorPriority {
  const friendlyError = mapAPIError(error);

  // Critical errors - require immediate attention
  if (error.status === 401 || error.status === 403) {
    return ErrorPriority.CRITICAL;
  }

  if (error.type === 'already_exists') {
    return ErrorPriority.CRITICAL;
  }

  // High priority - validation and data integrity issues
  if (error.status === 400 || error.status === 422 || error.status === 409) {
    return ErrorPriority.HIGH;
  }

  if (
    error.type === 'name_mismatch' ||
    error.type === 'dob_mismatch' ||
    error.type === 'parent_name_invalid'
  ) {
    return ErrorPriority.HIGH;
  }

  // Medium priority - server and network issues
  if (error.status >= 500 && error.status < 600) {
    return ErrorPriority.MEDIUM;
  }

  if (
    error.message?.includes('network') ||
    error.message?.includes('Network') ||
    error.message?.includes('timeout') ||
    error.message?.includes('Timeout')
  ) {
    return ErrorPriority.MEDIUM;
  }

  // Low priority - transient errors
  if (error.status === 429) {
    return ErrorPriority.LOW;
  }

  if (error.type === 'file_size' || error.type === 'unreadable') {
    return ErrorPriority.LOW;
  }

  // Default to medium priority
  return ErrorPriority.MEDIUM;
}

/**
 * Sort errors by priority (highest priority first)
 * 
 * @param errors - Array of error objects
 * @returns Sorted array of errors
 */
export function sortErrorsByPriority(errors: any[]): any[] {
  return [...errors].sort((a, b) => {
    const priorityA = getErrorPriority(a);
    const priorityB = getErrorPriority(b);
    return priorityA - priorityB;
  });
}

/**
 * Get the highest priority error from an array of errors
 * 
 * @param errors - Array of error objects
 * @returns The highest priority error, or null if array is empty
 */
export function getHighestPriorityError(errors: any[]): any | null {
  if (errors.length === 0) {
    return null;
  }

  const sorted = sortErrorsByPriority(errors);
  return sorted[0];
}

/**
 * Filter errors by minimum priority level
 * 
 * @param errors - Array of error objects
 * @param minPriority - Minimum priority level to include
 * @returns Filtered array of errors
 */
export function filterErrorsByPriority(
  errors: any[],
  minPriority: ErrorPriority
): any[] {
  return errors.filter((error) => getErrorPriority(error) <= minPriority);
}

/**
 * Group errors by priority level
 * 
 * @param errors - Array of error objects
 * @returns Object with errors grouped by priority
 */
export function groupErrorsByPriority(errors: any[]): Record<ErrorPriority, any[]> {
  const grouped: Record<ErrorPriority, any[]> = {
    [ErrorPriority.CRITICAL]: [],
    [ErrorPriority.HIGH]: [],
    [ErrorPriority.MEDIUM]: [],
    [ErrorPriority.LOW]: [],
  };

  errors.forEach((error) => {
    const priority = getErrorPriority(error);
    grouped[priority].push(error);
  });

  return grouped;
}

/**
 * Error manager for handling multiple errors with prioritization
 */
export class ErrorManager {
  private errors: any[] = [];

  /**
   * Add an error to the manager
   * 
   * @param error - The error to add
   */
  addError(error: any): void {
    this.errors.push(error);
  }

  /**
   * Add multiple errors to the manager
   * 
   * @param errors - Array of errors to add
   */
  addErrors(errors: any[]): void {
    this.errors.push(...errors);
  }

  /**
   * Get the highest priority error
   * 
   * @returns The highest priority error, or null if no errors
   */
  getHighestPriorityError(): any | null {
    return getHighestPriorityError(this.errors);
  }

  /**
   * Get all errors sorted by priority
   * 
   * @returns Sorted array of errors
   */
  getAllErrors(): any[] {
    return sortErrorsByPriority(this.errors);
  }

  /**
   * Get errors by priority level
   * 
   * @param priority - The priority level to filter by
   * @returns Array of errors with the specified priority
   */
  getErrorsByPriority(priority: ErrorPriority): any[] {
    return this.errors.filter((error) => getErrorPriority(error) === priority);
  }

  /**
   * Clear all errors
   */
  clearErrors(): void {
    this.errors = [];
  }

  /**
   * Remove a specific error
   * 
   * @param error - The error to remove
   */
  removeError(error: any): void {
    const index = this.errors.indexOf(error);
    if (index > -1) {
      this.errors.splice(index, 1);
    }
  }

  /**
   * Check if there are any errors
   * 
   * @returns true if there are errors, false otherwise
   */
  hasErrors(): boolean {
    return this.errors.length > 0;
  }

  /**
   * Get the count of errors
   * 
   * @returns Number of errors
   */
  getErrorCount(): number {
    return this.errors.length;
  }

  /**
   * Get the count of errors by priority
   * 
   * @param priority - The priority level
   * @returns Number of errors with the specified priority
   */
  getErrorCountByPriority(priority: ErrorPriority): number {
    return this.getErrorsByPriority(priority).length;
  }
}
