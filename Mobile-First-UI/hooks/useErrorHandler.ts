/**
 * Custom hook for comprehensive error handling
 */

import { useState, useCallback } from 'react';
import {
  mapAPIError,
  UserFriendlyError,
  getErrorMessage,
  getErrorTitle,
  isRecoverableError,
  getErrorDisplayType,
} from '@/utils/errorMessages';
import {
  getErrorPriority,
  getHighestPriorityError,
  ErrorManager,
  ErrorPriority,
} from '@/utils/errorPriority';
import { retryWithBackoff, isRetryableError, RetryOptions } from '@/utils/retry';

export interface ErrorState {
  error: any | null;
  friendlyError: UserFriendlyError | null;
  isRetrying: boolean;
}

export interface UseErrorHandlerReturn {
  // State
  error: any | null;
  friendlyError: UserFriendlyError | null;
  isRetrying: boolean;
  hasError: boolean;

  // Actions
  handleError: (error: any) => void;
  clearError: () => void;
  retry: (fn: () => Promise<any>, options?: RetryOptions) => Promise<any>;

  // Utilities
  getErrorMessage: () => string;
  getErrorTitle: () => string;
  isRecoverable: () => boolean;
  getDisplayType: () => 'inline' | 'toast' | 'modal';
  getPriority: () => ErrorPriority;
}

/**
 * Hook for handling errors with user-friendly messages, prioritization, and retry logic
 * 
 * @example
 * const { error, friendlyError, handleError, clearError, retry } = useErrorHandler();
 * 
 * try {
 *   await retry(() => fetchData());
 * } catch (err) {
 *   handleError(err);
 * }
 */
export function useErrorHandler(): UseErrorHandlerReturn {
  const [errorState, setErrorState] = useState<ErrorState>({
    error: null,
    friendlyError: null,
    isRetrying: false,
  });

  const handleError = useCallback((error: any) => {
    const friendlyError = mapAPIError(error);
    setErrorState({
      error,
      friendlyError,
      isRetrying: false,
    });
  }, []);

  const clearError = useCallback(() => {
    setErrorState({
      error: null,
      friendlyError: null,
      isRetrying: false,
    });
  }, []);

  const retry = useCallback(
    async <T,>(fn: () => Promise<T>, options?: RetryOptions): Promise<T> => {
      setErrorState((prev) => ({ ...prev, isRetrying: true }));
      
      try {
        const result = await retryWithBackoff(fn, {
          ...options,
          onRetry: (attempt, error) => {
            console.log(`Retry attempt ${attempt}:`, error.message);
            if (options?.onRetry) {
              options.onRetry(attempt, error);
            }
          },
        });
        
        // Clear error on success
        clearError();
        return result;
      } catch (error) {
        setErrorState((prev) => ({
          ...prev,
          isRetrying: false,
        }));
        throw error;
      }
    },
    [clearError]
  );

  const getErrorMessageFn = useCallback(() => {
    return errorState.error ? getErrorMessage(errorState.error) : '';
  }, [errorState.error]);

  const getErrorTitleFn = useCallback(() => {
    return errorState.error ? getErrorTitle(errorState.error) : '';
  }, [errorState.error]);

  const isRecoverableFn = useCallback(() => {
    return errorState.error ? isRecoverableError(errorState.error) : false;
  }, [errorState.error]);

  const getDisplayTypeFn = useCallback(() => {
    return errorState.error ? getErrorDisplayType(errorState.error) : 'toast';
  }, [errorState.error]);

  const getPriorityFn = useCallback(() => {
    return errorState.error ? getErrorPriority(errorState.error) : ErrorPriority.LOW;
  }, [errorState.error]);

  return {
    error: errorState.error,
    friendlyError: errorState.friendlyError,
    isRetrying: errorState.isRetrying,
    hasError: errorState.error !== null,
    handleError,
    clearError,
    retry,
    getErrorMessage: getErrorMessageFn,
    getErrorTitle: getErrorTitleFn,
    isRecoverable: isRecoverableFn,
    getDisplayType: getDisplayTypeFn,
    getPriority: getPriorityFn,
  };
}

/**
 * Hook for managing multiple errors with prioritization
 * 
 * @example
 * const { errors, addError, getHighestPriorityError, clearErrors } = useMultipleErrors();
 */
export function useMultipleErrors() {
  const [errorManager] = useState(() => new ErrorManager());
  const [, forceUpdate] = useState({});

  const addError = useCallback(
    (error: any) => {
      errorManager.addError(error);
      forceUpdate({});
    },
    [errorManager]
  );

  const addErrors = useCallback(
    (errors: any[]) => {
      errorManager.addErrors(errors);
      forceUpdate({});
    },
    [errorManager]
  );

  const getHighestPriorityErrorFn = useCallback(() => {
    return errorManager.getHighestPriorityError();
  }, [errorManager]);

  const getAllErrors = useCallback(() => {
    return errorManager.getAllErrors();
  }, [errorManager]);

  const clearErrors = useCallback(() => {
    errorManager.clearErrors();
    forceUpdate({});
  }, [errorManager]);

  const removeError = useCallback(
    (error: any) => {
      errorManager.removeError(error);
      forceUpdate({});
    },
    [errorManager]
  );

  return {
    errors: errorManager.getAllErrors(),
    hasErrors: errorManager.hasErrors(),
    errorCount: errorManager.getErrorCount(),
    addError,
    addErrors,
    getHighestPriorityError: getHighestPriorityErrorFn,
    getAllErrors,
    clearErrors,
    removeError,
    getErrorsByPriority: errorManager.getErrorsByPriority.bind(errorManager),
    getErrorCountByPriority: errorManager.getErrorCountByPriority.bind(errorManager),
  };
}
