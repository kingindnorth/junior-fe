import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import Colors from '@/constants/colors';
import type { KitType } from '@/context/OnboardingContext';

export interface KitCardProps {
  type: KitType;
  title: string;
  description: string;
  badge: string;
  badgeType: 'instant' | 'delivery';
  icon: keyof typeof Ionicons.glyphMap;
  details?: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}

export function KitCard({
  type,
  title,
  description,
  badge,
  badgeType,
  icon,
  details,
  selected,
  onPress,
  testID,
}: KitCardProps) {
  return (
    <Card
      variant={selected ? 'elevated' : 'outlined'}
      selected={selected}
      onPress={onPress}
      style={styles.card}
      testID={testID}
    >
      <View style={styles.cardHeader}>
        <View style={styles.iconContainer}>
          <Ionicons name={icon} size={32} color={Colors.primary} />
        </View>
        <View
          style={[
            styles.badge,
            badgeType === 'instant' ? styles.badgeInstant : styles.badgeDelivery,
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              badgeType === 'instant' ? styles.badgeTextInstant : styles.badgeTextDelivery,
            ]}
          >
            {badge}
          </Text>
        </View>
      </View>

      <View style={styles.cardContent}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardDescription}>{description}</Text>
        
        {details && (
          <View style={styles.detailsContainer}>
            <Ionicons
              name="information-circle-outline"
              size={16}
              color={Colors.textSecondary}
            />
            <Text style={styles.detailsText}>{details}</Text>
          </View>
        )}
      </View>

      {selected && (
        <View style={styles.checkmarkContainer}>
          <Ionicons name="checkmark-circle" size={28} color={Colors.accent} />
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  badgeInstant: {
    backgroundColor: Colors.accentLight,
  },
  badgeDelivery: {
    backgroundColor: Colors.primaryMuted,
  },
  badgeText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  badgeTextInstant: {
    color: Colors.accent,
  },
  badgeTextDelivery: {
    color: Colors.primary,
  },
  cardContent: {
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    lineHeight: 22,
    marginBottom: 12,
  },
  detailsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.background,
    padding: 12,
    borderRadius: 8,
    marginTop: 4,
  },
  detailsText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    lineHeight: 18,
    marginLeft: 8,
  },
  checkmarkContainer: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
});
