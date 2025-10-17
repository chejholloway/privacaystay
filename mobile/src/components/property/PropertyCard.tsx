import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ViewStyle,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Property } from '../../types';
import { useLocation } from '../../hooks/useLocation';

interface PropertyCardProps {
  property: Property;
  onPress: () => void;
  style?: ViewStyle;
}

const { width: screenWidth } = Dimensions.get('window');
// const cardWidth = (screenWidth - 48) / 2; // Account for padding and gap

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  onPress,
  style,
}) => {
  const [imageError, setImageError] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);

  const { formatDistance } = useLocation();

  const images = property.images as string[];
  const imageUri =
    images && images.length > 0 && !imageError
      ? images[0]
      : 'https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=400';

  // const distance = formatDistance(
  //   { latitude: property.latitude, longitude: property.longitude },
  //   'miles'
  // );

  const handleFavoritePress = () => {
    setIsFavorited(!isFavorited);
    // TODO: Implement favorite functionality
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  const formatRating = (rating: number) => {
    return rating.toFixed(1);
  };

  return (
    <TouchableOpacity
      style={[styles.container, style]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {/* Image */}
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: imageUri }}
          style={styles.image}
          onError={() => setImageError(true)}
          resizeMode="cover"
          alt={`${property.title} property image`}
        />

        {/* Favorite Button */}
        <TouchableOpacity
          style={styles.favoriteButton}
          onPress={handleFavoritePress}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons
            name={isFavorited ? 'heart' : 'heart-outline'}
            size={20}
            color={isFavorited ? '#FF385C' : '#fff'}
          />
        </TouchableOpacity>

        {/* Property Type Badge */}
        {property.property_type && (
          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText}>
              {property.property_type.charAt(0).toUpperCase() +
                property.property_type.slice(1)}
            </Text>
          </View>
        )}
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Location and Rating */}
        <View style={styles.header}>
          <Text style={styles.location} numberOfLines={1}>
            {property.city}, {property.state}
          </Text>
          {property.average_rating && (
            <View style={styles.rating}>
              <Ionicons name="star" size={12} color="#FFD700" />
              <Text style={styles.ratingText}>
                {formatRating(property.average_rating)}
              </Text>
            </View>
          )}
        </View>

        {/* Title */}
        <Text style={styles.title} numberOfLines={2}>
          {property.title}
        </Text>

        {/* Property Details */}
        <View style={styles.details}>
          <View style={styles.detailItem}>
            <Ionicons name="people" size={12} color="#666" />
            <Text style={styles.detailText}>{property.max_guests}</Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="bed" size={12} color="#666" />
            <Text style={styles.detailText}>{property.bedrooms}</Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="water" size={12} color="#666" />
            <Text style={styles.detailText}>{property.bathrooms}</Text>
          </View>
        </View>

        {/* Amenities */}
        {property.amenities && (property.amenities as string[]).length > 0 && (
          <View style={styles.amenities}>
            {(property.amenities as string[])
              .slice(0, 2)
              .map((amenity, index) => (
                <View key={index} style={styles.amenityBadge}>
                  <Text style={styles.amenityText}>{amenity}</Text>
                </View>
              ))}
            {(property.amenities as string[]).length > 2 && (
              <Text style={styles.moreAmenities}>
                +{(property.amenities as string[]).length - 2}
              </Text>
            )}
          </View>
        )}

        {/* Price */}
        <View style={styles.priceContainer}>
          <Text style={styles.price}>
            {formatPrice(property.price_per_night)}
          </Text>
          <Text style={styles.priceUnit}> / night</Text>
        </View>

        {/* Instant Book Badge */}
        {property.instant_book && (
          <View style={styles.instantBookBadge}>
            <Ionicons name="flash" size={10} color="#007AFF" />
            <Text style={styles.instantBookText}>Instant Book</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  imageContainer: {
    position: 'relative',
    height: 120,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  favoriteButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  typeBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '500',
  },
  content: {
    padding: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  location: {
    flex: 1,
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingText: {
    fontSize: 12,
    color: '#333',
    fontWeight: '500',
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    lineHeight: 18,
  },
  details: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    fontSize: 12,
    color: '#666',
  },
  amenities: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 8,
  },
  amenityBadge: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  amenityText: {
    fontSize: 10,
    color: '#666',
  },
  moreAmenities: {
    fontSize: 10,
    color: '#007AFF',
    fontWeight: '500',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  price: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  priceUnit: {
    fontSize: 12,
    color: '#666',
  },
  instantBookBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    alignSelf: 'flex-start',
  },
  instantBookText: {
    fontSize: 10,
    color: '#007AFF',
    fontWeight: '500',
  },
});
