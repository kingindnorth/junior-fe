# Shared UI Component Library

This directory contains reusable UI components for the abc Junior Account onboarding flow.

## Component Overview

### Core Input Components
- **Button**: Multi-variant button with loading and disabled states
- **Input**: Text input with validation states and keyboard configuration
- **Select**: Dropdown selector with search capability
- **RadioGroup**: Mutually exclusive option selector

### Layout Components
- **Card**: Container with elevation and border variants
- **BottomSheet**: Slide-up modal presentation
- **Modal**: Blocking dialog with backdrop

### Feedback Components
- **Toast**: Auto-dismissing notification
- **StepProgress**: Multi-step progress indicator
- **SkeletonLoader**: Loading state placeholder

### Legacy Components
- **OTPInput**: Multi-digit code entry (re-exported from parent components)

## Usage

```typescript
import { Button, Input, Card } from '@/components/ui';

// Use components in your screens
<Card variant="elevated">
  <Input state="default" placeholder="Enter name" />
  <Button variant="primary" size="large">Submit</Button>
</Card>
```

## Requirements

This component library satisfies Requirements 10.1-10.11 from the extended onboarding flow specification.

## Development

Each component should:
- Follow React Native best practices
- Support TypeScript with proper type definitions
- Include accessibility features
- Handle loading and error states
- Be fully testable with property-based tests
