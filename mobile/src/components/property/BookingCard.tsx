import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

interface Property {
  id: string;
  title: string;
  price_per_night: number;
  average_rating?: number;
  review_count: number;
  instant_book: boolean;
}

interface BookingCardProps {
  property: Property;
  onBookPress: () => void;
  onContactHost: () => void;
  onCallHost: () => void;
}

// const { width: screenWidth } = Dimensions.get('window');

export const BookingCard: React.FC<BookingCardProps> = ({
  property,
  onBookPress,
  onContactHost,
  onCallHost,
}) => {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.priceSection}>
              <Text style={styles.price}>
                {formatPrice(property.price_per_night)}
                <Text style={styles.priceUnit}> / night</Text>
              </Text>
              {property.average_rating && (
                <View style={styles.rating}>
                  <Ionicons name="star" size={12} color="#FFD700" />
                  <Text style={styles.ratingText}>
                    {property.average_rating.toFixed(1)}
                  </Text>
                  <Text style={styles.reviewCount}>
                    ({property.review_count})
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.bookButton} onPress={onBookPress}>
              <Text style={styles.bookButtonText}>Check availability</Text>
            </TouchableOpacity>

            {property.instant_book && (
              <View style={styles.instantBookInfo}>
                <Ionicons name="flash" size={14} color="#007AFF" />
                <Text style={styles.instantBookText}>
                  You won&apos;t be charged yet
                </Text>
              </View>
            )}
          </View>

          <View style={styles.contactOptions}>
            <TouchableOpacity
              style={styles.contactButton}
              onPress={onContactHost}
            >
              <Ionicons name="chatbubble-outline" size={20} color="#007AFF" />
              <Text style={styles.contactButtonText}>Message</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.contactButton} onPress={onCallHost}>
              <Ionicons name="call-outline" size={20} color="#007AFF" />
              <Text style={styles.contactButtonText}>Call</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'transparent',
  },
  safeArea: {
    backgroundColor: '#fff',
  },
  card: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  header: {
    marginBottom: 16,
  },
  priceSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  price: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
  },
  priceUnit: {
    fontSize: 16,
    fontWeight: '400',
    color: '#666',
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginLeft: 4,
  },
  reviewCount: {
    fontSize: 14,
    color: '#666',
    marginLeft: 2,
  },
  actions: {
    marginBottom: 12,
  },
  bookButton: {
    backgroundColor: '#FF385C',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  bookButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  instantBookInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  instantBookText: {
    fontSize: 14,
    color: '#007AFF',
    marginLeft: 4,
  },
  contactOptions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  contactButtonText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
    marginLeft: 8,
  },
});
