import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface GuestCounts {
  adults: number;
  children: number;
  infants: number;
  pets: number;
}

interface GuestSelectorProps {
  guests: GuestCounts;
  onGuestsChange: (guests: GuestCounts) => void;
  maxGuests: number;
}

interface GuestRowProps {
  title: string;
  subtitle: string;
  count: number;
  onIncrement: () => void;
  onDecrement: () => void;
  minCount?: number;
  maxCount?: number;
  disabled?: boolean;
}

const GuestRow: React.FC<GuestRowProps> = ({
  title,
  subtitle,
  count,
  onIncrement,
  onDecrement,
  minCount = 0,
  maxCount = 10,
  disabled = false,
}) => {
  const canDecrement = count > minCount && !disabled;
  const canIncrement = count < maxCount && !disabled;

  return (
    <View style={styles.guestRow}>
      <View style={styles.guestInfo}>
        <Text style={styles.guestTitle}>{title}</Text>
        <Text style={styles.guestSubtitle}>{subtitle}</Text>
      </View>

      <View style={styles.counterContainer}>
        <TouchableOpacity
          style={[
            styles.counterButton,
            !canDecrement && styles.counterButtonDisabled,
          ]}
          onPress={onDecrement}
          disabled={!canDecrement}
        >
          <Ionicons
            name="remove"
            size={20}
            color={canDecrement ? '#007AFF' : '#ccc'}
          />
        </TouchableOpacity>

        <Text style={styles.counterText}>{count}</Text>

        <TouchableOpacity
          style={[
            styles.counterButton,
            !canIncrement && styles.counterButtonDisabled,
          ]}
          onPress={onIncrement}
          disabled={!canIncrement}
        >
          <Ionicons
            name="add"
            size={20}
            color={canIncrement ? '#007AFF' : '#ccc'}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export const GuestSelector: React.FC<GuestSelectorProps> = ({
  guests,
  onGuestsChange,
  maxGuests,
}) => {
  const totalCountedGuests = guests.adults + guests.children;
  const remainingCapacity = maxGuests - totalCountedGuests;

  const updateGuests = (field: keyof GuestCounts, value: number) => {
    onGuestsChange({
      ...guests,
      [field]: Math.max(0, value),
    });
  };

  const canAddAdults = totalCountedGuests < maxGuests;
  const canAddChildren = totalCountedGuests < maxGuests;

  return (
    <View style={styles.container}>
      {/* Adults */}
      <GuestRow
        title="Adults"
        subtitle="Age 13+"
        count={guests.adults}
        onIncrement={() => updateGuests('adults', guests.adults + 1)}
        onDecrement={() => updateGuests('adults', guests.adults - 1)}
        minCount={1}
        maxCount={maxGuests}
        disabled={!canAddAdults && guests.adults === 0}
      />

      {/* Children */}
      <GuestRow
        title="Children"
        subtitle="Ages 2-12"
        count={guests.children}
        onIncrement={() => updateGuests('children', guests.children + 1)}
        onDecrement={() => updateGuests('children', guests.children - 1)}
        minCount={0}
        maxCount={remainingCapacity + guests.children}
        disabled={!canAddChildren && guests.children === 0}
      />

      {/* Infants */}
      <GuestRow
        title="Infants"
        subtitle="Under 2"
        count={guests.infants}
        onIncrement={() => updateGuests('infants', guests.infants + 1)}
        onDecrement={() => updateGuests('infants', guests.infants - 1)}
        minCount={0}
        maxCount={5} // Reasonable limit for infants
      />

      {/* Pets */}
      <GuestRow
        title="Pets"
        subtitle="Service animals welcome"
        count={guests.pets}
        onIncrement={() => updateGuests('pets', guests.pets + 1)}
        onDecrement={() => updateGuests('pets', guests.pets - 1)}
        minCount={0}
        maxCount={3} // Reasonable limit for pets
      />

      {/* Guest limit info */}
      <View style={styles.infoContainer}>
        <Ionicons name="information-circle-outline" size={16} color="#666" />
        <Text style={styles.infoText}>
          This property can accommodate up to {maxGuests} guests.
          {totalCountedGuests > maxGuests && (
            <Text style={styles.errorText}>
              {' '}
              You have selected {totalCountedGuests} guests, which exceeds the
              limit.
            </Text>
          )}
        </Text>
      </View>

      {/* Summary */}
      <View style={styles.summaryContainer}>
        <Text style={styles.summaryText}>
          Total: {totalCountedGuests} guest{totalCountedGuests !== 1 ? 's' : ''}
          {guests.infants > 0 &&
            `, ${guests.infants} infant${guests.infants !== 1 ? 's' : ''}`}
          {guests.pets > 0 &&
            `, ${guests.pets} pet${guests.pets !== 1 ? 's' : ''}`}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  guestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  guestInfo: {
    flex: 1,
  },
  guestTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 2,
  },
  guestSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  counterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  counterButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  counterButtonDisabled: {
    borderColor: '#e0e0e0',
    backgroundColor: '#f8f8f8',
  },
  counterText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginHorizontal: 16,
    minWidth: 20,
    textAlign: 'center',
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 12,
    paddingHorizontal: 4,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
    lineHeight: 20,
  },
  errorText: {
    color: '#FF3B30',
    fontWeight: '500',
  },
  summaryContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  summaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
});
