import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PropertyAmenitiesProps {
  amenities: string[];
}

const AMENITY_ICONS: Record<string, string> = {
  WiFi: 'wifi',
  Kitchen: 'restaurant',
  Parking: 'car',
  'Air Conditioning': 'snow',
  Heating: 'flame',
  TV: 'tv',
  Washer: 'refresh',
  Dryer: 'refresh-circle',
  Pool: 'water',
  Gym: 'fitness',
  Elevator: 'arrow-up',
  Balcony: 'home',
};

export const PropertyAmenities: React.FC<PropertyAmenitiesProps> = ({
  amenities,
}) => {
  if (!amenities || amenities.length === 0) {
    return null;
  }

  const displayedAmenities = amenities.slice(0, 8);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Amenities</Text>

      <View style={styles.amenitiesGrid}>
        {displayedAmenities.map((amenity, index) => (
          <View key={index} style={styles.amenityItem}>
            <View style={styles.amenityIcon}>
              <Ionicons
                name={
                  (AMENITY_ICONS[amenity] as keyof typeof Ionicons.glyphMap) ||
                  'checkmark-circle'
                }
                size={20}
                color="#333"
              />
            </View>
            <Text style={styles.amenityText}>{amenity}</Text>
          </View>
        ))}
      </View>

      {amenities.length > 8 && (
        <Text style={styles.moreText}>
          +{amenities.length - 8} more amenities
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  amenitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  amenityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '50%',
    paddingVertical: 8,
  },
  amenityIcon: {
    width: 24,
    alignItems: 'center',
    marginRight: 12,
  },
  amenityText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  moreText: {
    fontSize: 14,
    color: '#007AFF',
    marginTop: 8,
    fontWeight: '500',
  },
});
