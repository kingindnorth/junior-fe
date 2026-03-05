/**
 * Example component demonstrating comprehensive error handling
 * This is a reference implementation showing all error handling patterns
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Toast } from '@/components/ui/Toast';
import { useErrorHandler } from '@/hooks/useErrorHandler';
import Colors from '@/constants/colors';

export function ErrorHandlingExample() {
  // Form state
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  
  // Error handler hook
  const {
    hasError,
    friendlyError,
    handleError,
    clearError,
    retry,
    isRetrying,
    isRecoverable,
  } = useErrorHandler();

  // Handle email input change
  const handleEmailChange = (text: string) => {
    setEmail(text);
    // Clear inline error on user input
    if (emailError) {
      setEmailError('');
    }
    // Clear toast error if any
    if (hasError) {
      clearError();
    }
  };

  // Validate email
  const validateEmail = (): boolean => {
    if (!email) {
      setEmailError('Email is required');
      return false;
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setEmailError('Please enter a valid email address');
      return false;
    }
    
    return true;
  };

  // Simulate API call with different error scenarios
  const simulateAPICall = async (scenario: 'success' | 'network' | 'validation' | 'server') => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    switch (scenario) {
      case 'success':
        return { success: true };
      
      case 'network':
        throw new Error('Network request failed');
      
      case 'validation':
        throw {
          status: 422,
          message: 'Email is already registered',
        };
      
      case 'server':
        throw {
          status: 500,
          message: 'Internal server error',
        };
      
      default:
        return { success: true };
    }
  };

  // Handle form submission with retry
  const handleSubmit = async () => {
    // Inline validation first
    if (!validateEmail()) {
      return;
    }

    try {
      // Simulate network error (will be retried automatically)
      await retry(
        () => simulateAPICall('network'),
        {
          maxRetries: 3,
          baseDelay: 1000,
          onRetry: (attempt) => {
            console.log(`Retrying... Attempt ${attempt}`);
          },
        }
      );
      
      // Success
      console.log('Success!');
    } catch (error) {
      // Handle error with user-friendly message
      handleError(error);
    }
  };

  // Test different error scenarios
  const testErrorScenario = async (scenario: 'network' | 'validation' | 'server') => {
    try {
      await simulateAPICall(scenario);
    } catch (error) {
      handleError(error);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Error Handling Demo</Text>
        <Text style={styles.description}>
          This demonstrates all error handling patterns:
        </Text>

        {/* Inline field error example */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. Inline Field Errors</Text>
          <Input
            value={email}
            onChangeText={handleEmailChange}
            error={emailError}
            label="Email Address"
            placeholder="Enter your email"
            keyboardType="email-address"
          />
        </View>

        {/* Submit button with retry */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. Retry with Exponential Backoff</Text>
          <Button
            variant="primary"
            onPress={handleSubmit}
            loading={isRetrying}
          >
            {isRetrying ? 'Retrying...' : 'Submit (with auto-retry)'}
          </Button>
        </View>

        {/* Test different error scenarios */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. Test Error Scenarios</Text>
          
          <Button
            variant="outline"
            onPress={() => testErrorScenario('network')}
            style={styles.testButton}
          >
            Test Network Error (Toast)
          </Button>
          
          <Button
            variant="outline"
            onPress={() => testErrorScenario('validation')}
            style={styles.testButton}
          >
            Test Validation Error (Inline)
          </Button>
          
          <Button
            variant="outline"
            onPress={() => testErrorScenario('server')}
            style={styles.testButton}
          >
            Test Server Error (Toast)
          </Button>
        </View>

        {/* Error info display */}
        {hasError && friendlyError && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Current Error Info:</Text>
            <View style={styles.errorInfo}>
              <Text style={styles.errorInfoLabel}>Title:</Text>
              <Text style={styles.errorInfoValue}>{friendlyError.title}</Text>
              
              <Text style={styles.errorInfoLabel}>Message:</Text>
              <Text style={styles.errorInfoValue}>{friendlyError.message}</Text>
              
              <Text style={styles.errorInfoLabel}>Display Type:</Text>
              <Text style={styles.errorInfoValue}>{friendlyError.displayType}</Text>
              
              <Text style={styles.errorInfoLabel}>Recoverable:</Text>
              <Text style={styles.errorInfoValue}>
                {friendlyError.recoverable ? 'Yes' : 'No'}
              </Text>
              
              {isRecoverable() && (
                <Button
                  variant="secondary"
                  onPress={clearError}
                  style={styles.clearButton}
                >
                  Clear Error
                </Button>
              )}
            </View>
          </View>
        )}
      </View>

      {/* Toast for transient errors */}
      {hasError && friendlyError?.displayType === 'toast' && (
        <Toast
          visible={hasError}
          message={friendlyError.message}
          type="error"
          duration={5000}
          onDismiss={clearError}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    marginBottom: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
    marginBottom: 12,
  },
  testButton: {
    marginBottom: 8,
  },
  errorInfo: {
    backgroundColor: Colors.card,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  errorInfoLabel: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textSecondary,
    marginTop: 8,
  },
  errorInfoValue: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    marginTop: 4,
  },
  clearButton: {
    marginTop: 12,
  },
});
