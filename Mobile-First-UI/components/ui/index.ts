/**
 * Shared UI Component Library
 * 
 * This module exports all reusable UI components for the abc Junior Account
 * onboarding flow. Components follow consistent design patterns and support
 * various states and variants.
 * 
 * Requirements: 10.1-10.11
 */

// Core input components
export { Button } from './Button';
export { Input } from './Input';
export { Select } from './Select';
export { RadioGroup } from './RadioGroup';

// Layout and container components
export { Card } from './Card';
export { BottomSheet } from './BottomSheet';
export { Modal } from './Modal';

// Feedback and progress components
export { Toast } from './Toast';
export { StepProgress } from './StepProgress';
export { SkeletonLoader } from './SkeletonLoader';

// Re-export existing OTPInput component for consistency
export { default as OTPInput } from '../OTPModal';

// Type exports for component props
export type { ButtonProps, ButtonVariant, ButtonSize } from './Button';
export type { InputProps, InputState } from './Input';
export type { SelectProps, SelectOption } from './Select';
export type { RadioGroupProps, RadioOption } from './RadioGroup';
export type { CardProps, CardVariant } from './Card';
export type { BottomSheetProps } from './BottomSheet';
export type { ModalProps } from './Modal';
export type { ToastProps, ToastType } from './Toast';
export type { StepProgressProps, Step } from './StepProgress';
export type { SkeletonLoaderProps } from './SkeletonLoader';
