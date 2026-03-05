# Error Handling Guide

This guide explains how to use the comprehensive error handling system in the abc Junior Account onboarding application.

## Overview

The error handling system provides:

1. **Inline field errors** - Display validation errors below form fields
2. **Toast notifications** - Show transient errors (network timeouts, etc.)
3. **Full-page error fallback** - Catch critical errors with ErrorBoundary
4. **Retry functionality** - Automatic retry with exponential backoff
5. **User-friendly messages** - Map API errors to readable messages
6. **Error prioritization** - Handle multiple errors by showing the most critical first

## Components

### 1. Inline Field Errors

Use the `Input` component which has built-in error display:

```tsx
import { Input } from '@/components/ui/Input';

function MyForm() {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  const handleChange = (text: string) => {
    setValue(text);
    // Clear error on user input
    if (error) {
      setError('');
    }
  };

  const validate = () => {
    if (value.length < 10) {
      setError('Mobile number must be 10 digits');
      return false;
    }
    return true;
  };

  return (
    <Input
      value={value}
      onChangeText={handleChange}
      error={error}
      label="Mobile Number"
      keyboardType="phone-pad"
    />
  );
}
```

### 2. Toast Notifications

Use the `Toast` component for transient errors:

```tsx
import { Toast } from '@/components/ui/Toast';
import { useState } from 'react';

function MyScreen() {
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'error' | 'success'>('error');

  const showError = (message: string) => {
    setToastMessage(message);
    setToastType('error');
    setToastVisible(true);
  };

  const handleNetworkError = async () => {
    try {
      await fetchData();
    } catch (error) {
      showError('Connection issue. Please check your internet and try again.');
    }
  };

  return (
    <>
      {/* Your screen content */}
      <Toast
        visible={toastVisible}
        message={toastMessage}
        type={toastType}
        duration={3000}
        onDismiss={() => setToastVisible(false)}
      />
    </>
  );
}
```

### 3. Full-Page Error Fallback

Wrap your app with `ErrorBoundary`:

```tsx
import { ErrorBoundary } from '@/components/ErrorBoundary';

function App() {
  return (
    <ErrorBoundary>
      <YourApp />
    </ErrorBoundary>
  );
}
```

### 4. Using the Error Handler Hook

The `useErrorHandler` hook provides a complete error handling solution:

```tsx
import { useErrorHandler } from '@/hooks/useErrorHandler';
import { Toast } from '@/components/ui/Toast';

function MyScreen() {
  const {
    error,
    friendlyError,
    isRetrying,
    hasError,
    handleError,
    clearError,
    retry,
    getDisplayType,
  } = useErrorHandler();

  const fetchData = async () => {
    try {
      // Automatically retry with exponential backoff
      const data = await retry(
        () => fetch('/api/data').then(r => r.json()),
        { maxRetries: 3, baseDelay: 1000 }
      );
      return data;
    } catch (err) {
      handleError(err);
    }
  };

  return (
    <>
      {/* Your screen content */}
      
      {hasError && getDisplayType() === 'toast' && (
        <Toast
          visible={hasError}
          message={friendlyError?.message || ''}
          type="error"
          onDismiss={clearError}
        />
      )}
    </>
  );
}
```

### 5. Retry with Exponential Backoff

Use the retry utilities directly:

```tsx
import { retryWithBackoff, isRetryableError } from '@/utils/retry';

async function fetchWithRetry() {
  try {
    const data = await retryWithBackoff(
      () => fetch('/api/data').then(r => r.json()),
      {
        maxRetries: 3,
        baseDelay: 1000,
        maxDelay: 10000,
        onRetry: (attempt, error) => {
          console.log(`Retry attempt ${attempt}:`, error.message);
        },
      }
    );
    return data;
  } catch (error) {
    if (isRetryableError(error)) {
      // Show retry button
    } else {
      // Show error without retry option
    }
  }
}
```

### 6. User-Friendly Error Messages

Map API errors to user-friendly messages:

```tsx
import { mapAPIError, getErrorMessage } from '@/utils/errorMessages';

async function handleAPICall() {
  try {
    await fetch('/api/verify');
  } catch (error) {
    const friendlyError = mapAPIError(error);
    
    // Display based on type
    if (friendlyError.displayType === 'inline') {
      setFieldError(friendlyError.message);
    } else if (friendlyError.displayType === 'toast') {
      showToast(friendlyError.message);
    } else {
      showModal(friendlyError.title, friendlyError.message);
    }
    
    // Show retry button if recoverable
    if (friendlyError.recoverable && friendlyError.action === 'retry') {
      setShowRetryButton(true);
    }
  }
}
```

### 7. Error Prioritization

Handle multiple errors by showing the most critical first:

```tsx
import { useMultipleErrors } from '@/hooks/useErrorHandler';
import { ErrorPriority } from '@/utils/errorPriority';

function MyForm() {
  const {
    errors,
    hasErrors,
    addError,
    getHighestPriorityError,
    clearErrors,
  } = useMultipleErrors();

  const validateForm = () => {
    // Collect all validation errors
    if (!name) addError({ type: 'validation', field: 'name', message: 'Name is required' });
    if (!email) addError({ type: 'validation', field: 'email', message: 'Email is required' });
    if (!phone) addError({ type: 'validation', field: 'phone', message: 'Phone is required' });
    
    // Display only the highest priority error
    if (hasErrors) {
      const topError = getHighestPriorityError();
      showError(topError);
    }
  };

  return (
    // Your form
  );
}
```

## Error Types and Display

| Error Type | Display Method | Recoverable | Example |
|------------|---------------|-------------|---------|
| Field validation | Inline | Yes | "Mobile number must be 10 digits" |
| Network timeout | Toast | Yes | "Connection issue. Please try again." |
| Server error (5xx) | Toast | Yes | "Something went wrong. Please try again later." |
| Authentication (401) | Modal | No | "Your session has expired. Please log in again." |
| Name mismatch | Inline | No | "Name does not match your records." |
| File too large | Inline | Yes | "Please upload a file smaller than 5MB." |

## Error Priority Levels

1. **CRITICAL** - Authentication, authorization, account conflicts
   - Requires immediate attention
   - Usually shown in modals
   - Example: "Account already exists"

2. **HIGH** - Validation errors, data mismatches
   - Blocks user progress
   - Shown inline or in modals
   - Example: "Name mismatch"

3. **MEDIUM** - Server errors, network issues
   - Can be retried
   - Shown in toasts
   - Example: "Server error"

4. **LOW** - Transient errors, warnings
   - Minor issues
   - Shown in toasts
   - Example: "File too large"

## Best Practices

1. **Clear errors on user input** - When a user starts typing in a field with an error, clear the error
2. **Use appropriate display types** - Inline for field errors, toast for transient errors, modal for critical errors
3. **Provide retry options** - For recoverable errors, always show a retry button
4. **Show one error at a time** - Use error prioritization to show the most critical error first
5. **Use user-friendly messages** - Never show raw error codes or technical messages to users
6. **Log errors for debugging** - While showing friendly messages to users, log the actual errors for debugging

## Example: Complete Form with Error Handling

```tsx
import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Toast } from '@/components/ui/Toast';
import { useErrorHandler } from '@/hooks/useErrorHandler';

function PassportVerifyScreen() {
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  
  const {
    hasError,
    friendlyError,
    handleError,
    clearError,
    retry,
    isRetrying,
  } = useErrorHandler();

  const handleNameChange = (text: string) => {
    setName(text);
    // Clear error on user input
    if (nameError) {
      setNameError('');
    }
  };

  const validateAndSubmit = async () => {
    // Inline validation
    if (!name) {
      setNameError('Name is required');
      return;
    }

    try {
      // API call with automatic retry
      await retry(
        () => fetch('/api/verify', {
          method: 'POST',
          body: JSON.stringify({ name }),
        }).then(r => r.json()),
        { maxRetries: 3 }
      );
      
      // Success - navigate to next screen
      router.push('/next-screen');
    } catch (error) {
      // Handle error with user-friendly message
      handleError(error);
    }
  };

  return (
    <View style={styles.container}>
      <Input
        value={name}
        onChangeText={handleNameChange}
        error={nameError}
        label="Full Name"
        placeholder="Enter your full name"
      />

      <Button
        variant="primary"
        onPress={validateAndSubmit}
        loading={isRetrying}
      >
        Continue
      </Button>

      {/* Toast for transient errors */}
      {hasError && friendlyError?.displayType === 'toast' && (
        <Toast
          visible={hasError}
          message={friendlyError.message}
          type="error"
          onDismiss={clearError}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 16,
  },
});
```

## Testing Error Handling

When testing, you can simulate different error scenarios:

```tsx
// Simulate network error
throw new Error('Network request failed');

// Simulate timeout
throw new Error('Request timeout');

// Simulate API error with status code
throw { status: 500, message: 'Internal server error' };

// Simulate domain-specific error
throw { type: 'name_mismatch', message: 'Name does not match' };
```
