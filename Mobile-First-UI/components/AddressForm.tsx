import React from "react";
import { View, StyleSheet } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Input } from "@/components/ui/Input";
import type { Address } from "@/services/api";

interface AddressFormProps {
  address: Partial<Address>;
  onChange: (field: keyof Address, value: string) => void;
  errors?: Partial<Record<keyof Address, string>>;
  disabled?: boolean;
  testID?: string;
}

/**
 * Reusable AddressForm component for collecting address information
 * Used in nominee details, address confirmation, and other screens
 * Requirements 3.4, 6.5
 */
export default function AddressForm({
  address,
  onChange,
  errors = {},
  disabled = false,
  testID = "address-form",
}: AddressFormProps) {
  return (
    <View style={styles.container}>
      {/* Address Line 1 */}
      <Animated.View entering={FadeInDown.delay(100).springify()}>
        <Input
          label="Address Line 1"
          value={address.line1 || ""}
          onChangeText={(text) => onChange("line1", text)}
          placeholder="House/Flat No., Building Name"
          error={errors.line1}
          disabled={disabled}
          testID={`${testID}-line1`}
        />
      </Animated.View>

      {/* Address Line 2 (Optional) */}
      <Animated.View entering={FadeInDown.delay(150).springify()}>
        <Input
          label="Address Line 2 (Optional)"
          value={address.line2 || ""}
          onChangeText={(text) => onChange("line2", text)}
          placeholder="Street, Area, Locality"
          error={errors.line2}
          disabled={disabled}
          testID={`${testID}-line2`}
        />
      </Animated.View>

      {/* City */}
      <Animated.View entering={FadeInDown.delay(200).springify()}>
        <Input
          label="City"
          value={address.city || ""}
          onChangeText={(text) => onChange("city", text)}
          placeholder="Enter city"
          error={errors.city}
          disabled={disabled}
          testID={`${testID}-city`}
        />
      </Animated.View>

      {/* State */}
      <Animated.View entering={FadeInDown.delay(250).springify()}>
        <Input
          label="State"
          value={address.state || ""}
          onChangeText={(text) => onChange("state", text)}
          placeholder="Enter state"
          error={errors.state}
          disabled={disabled}
          testID={`${testID}-state`}
        />
      </Animated.View>

      {/* Pincode */}
      <Animated.View entering={FadeInDown.delay(300).springify()}>
        <Input
          label="Pincode"
          value={address.pincode || ""}
          onChangeText={(text) => onChange("pincode", text)}
          placeholder="Enter 6-digit pincode"
          keyboardType="number-pad"
          maxLength={6}
          error={errors.pincode}
          disabled={disabled}
          testID={`${testID}-pincode`}
        />
      </Animated.View>

      {/* Country */}
      <Animated.View entering={FadeInDown.delay(350).springify()}>
        <Input
          label="Country"
          value={address.country || "India"}
          onChangeText={(text) => onChange("country", text)}
          placeholder="Enter country"
          error={errors.country}
          disabled={disabled}
          testID={`${testID}-country`}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 0, // Spacing is handled by Input component's marginBottom
  },
});
