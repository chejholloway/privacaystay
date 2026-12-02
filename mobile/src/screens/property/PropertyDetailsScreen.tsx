import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Share,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { ImageGallery } from "../../components/property/ImageGallery";
import { PropertyAmenities } from "../../components/property/PropertyAmenities";
import log from "../../utils/logger";
import { PropertyReviews } from "../../components/property/PropertyReviews";
import { HostInfo } from "../../components/property/HostInfo";
import { BookingCard } from "../../components/property/BookingCard";
import { useLocation } from "../../hooks/useLocation";
import { RootStackParamList } from "../../navigation/types";
import { Property } from "../../types";

type PropertyDetailsRouteProp = RouteProp<
  RootStackParamList,
  "PropertyDetails"
>;

const { height: screenHeight } = Dimensions.get("window");

export const PropertyDetailsScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<PropertyDetailsRouteProp>();
  const { propertyId } = route.params;

  const [isFavorited, setIsFavorited] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);

  const { formatDistance } = useLocation();

  // Mock property data - in a real app, this would come from an API
  const property: Property = {
    id: propertyId,
    title: "Beautiful Modern Apartment in Downtown",
    description:
      "Experience luxury living in this stunning modern apartment located in the heart of downtown. This spacious 2-bedroom, 2-bathroom unit features floor-to-ceiling windows with breathtaking city views.",
    price_per_night: 185,
    max_guests: 4,
    bedrooms: 2,
    bathrooms: 2,
    property_type: "apartment",
    city: "San Francisco",
    state: "California",
    country: "United States",
    latitude: 37.7749,
    longitude: -122.4194,
    images: [
      "https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/2029667/pexels-photo-2029667.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    amenities: [
      "WiFi",
      "Kitchen",
      "Parking",
      "Air Conditioning",
      "Heating",
      "TV",
      "Washer",
      "Dryer",
      "Pool",
      "Gym",
      "Elevator",
      "Balcony",
    ],
    average_rating: 4.8,
    review_count: 127,
    instant_book: true,
    host_id: "host-123",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const distance = formatDistance(
    { latitude: property.latitude, longitude: property.longitude },
    "miles"
  );

  const handleFavoritePress = () => {
    setIsFavorited(!isFavorited);
  };

  const handleSharePress = async () => {
    try {
      await Share.share({
        message: `Check out this amazing property: ${property.title}`,
      });
    } catch (error) {
      log.error("Error sharing property:", error);
    }
  };

  const handleBookPress = () => {
    log.info("Book property pressed", { propertyId: property.id });
    (
      navigation as unknown as {
        navigate: (screen: string, params?: unknown) => void;
      }
    ).navigate("Booking", { property });
  };

  const handleContactHost = () => {
    log.info("Contact host pressed", { propertyId: property.id });
    // TODO: Implement contact host functionality
  };

  const handleCallHost = () => {
    log.info("Call host pressed", { propertyId: property.id });
    // TODO: Implement call host functionality
  };

  // const formatPrice = (price: number) => {
  //   return new Intl.NumberFormat('en-US', {
  //     style: 'currency',
  //     currency: 'USD',
  //     minimumFractionDigits: 0,
  //     maximumFractionDigits: 0,
  //   }).format(price);
  // };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Image Gallery */}
        <View style={styles.imageContainer}>
          <ImageGallery images={property.images} />

          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>

            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.headerButton}
                onPress={handleSharePress}
              >
                <Ionicons name="share-outline" size={24} color="#fff" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.headerButton}
                onPress={handleFavoritePress}
              >
                <Ionicons
                  name={isFavorited ? "heart" : "heart-outline"}
                  size={24}
                  color={isFavorited ? "#FF385C" : "#fff"}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Property Information */}
        <View style={styles.content}>
          <View style={styles.propertyInfo}>
            <Text style={styles.title}>{property.title}</Text>

            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={16} color="#666" />
              <Text style={styles.locationText}>
                {property.city}, {property.state}
              </Text>
              {distance && (
                <Text style={styles.distanceText}>• {distance} away</Text>
              )}
            </View>

            <View style={styles.ratingSection}>
              <View style={styles.rating}>
                <Ionicons name="star" size={16} color="#FFD700" />
                <Text style={styles.ratingText}>{property.average_rating}</Text>
                <Text style={styles.reviewCount}>
                  ({property.review_count} reviews)
                </Text>
              </View>
              {property.instant_book && (
                <View style={styles.instantBookBadge}>
                  <Ionicons name="flash" size={14} color="#007AFF" />
                  <Text style={styles.instantBookText}>Instant Book</Text>
                </View>
              )}
            </View>

            <View style={styles.detailsRow}>
              <View style={styles.detailItem}>
                <Ionicons name="people" size={16} color="#666" />
                <Text style={styles.detailText}>
                  {property.max_guests} guests
                </Text>
              </View>
              <View style={styles.detailItem}>
                <Ionicons name="bed" size={16} color="#666" />
                <Text style={styles.detailText}>
                  {property.bedrooms} bedrooms
                </Text>
              </View>
              <View style={styles.detailItem}>
                <Ionicons name="water" size={16} color="#666" />
                <Text style={styles.detailText}>
                  {property.bathrooms} bathrooms
                </Text>
              </View>
            </View>
          </View>

          {/* Host Information */}
          <HostInfo hostId={property.host_id} />

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About this place</Text>
            <Text style={styles.description}>
              {showFullDescription
                ? property.description
                : property.description.substring(0, 200) + "..."}
            </Text>
            <TouchableOpacity
              onPress={() => setShowFullDescription(!showFullDescription)}
            >
              <Text style={styles.showMoreText}>
                {showFullDescription ? "Show less" : "Show more"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Amenities */}
          <PropertyAmenities amenities={property.amenities} />

          {/* Reviews */}
          <PropertyReviews
            propertyId={property.id}
            averageRating={property.average_rating ?? undefined}
            reviewCount={property.review_count}
          />

          {/* Bottom spacing for booking card */}
          <View style={styles.bottomSpacing} />
        </View>
      </ScrollView>

      {/* Booking Card */}
      <BookingCard
        property={property as any}
        onBookPress={handleBookPress}
        onContactHost={handleContactHost}
        onCallHost={handleCallHost}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  scrollView: {
    flex: 1,
  },
  imageContainer: {
    height: screenHeight * 0.4,
    position: "relative",
  },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
    zIndex: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerActions: {
    flexDirection: "row",
    gap: 12,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  propertyInfo: {
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#333",
    marginBottom: 8,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  locationText: {
    fontSize: 16,
    color: "#666",
    marginLeft: 4,
  },
  distanceText: {
    fontSize: 16,
    color: "#007AFF",
    marginLeft: 4,
  },
  ratingSection: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  rating: {
    flexDirection: "row",
    alignItems: "center",
  },
  ratingText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginLeft: 4,
  },
  reviewCount: {
    fontSize: 16,
    color: "#666",
    marginLeft: 4,
  },
  instantBookBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e3f2fd",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  instantBookText: {
    fontSize: 12,
    color: "#007AFF",
    fontWeight: "500",
    marginLeft: 4,
  },
  detailsRow: {
    flexDirection: "row",
    gap: 20,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  detailText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 4,
  },
  section: {
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    color: "#333",
    marginBottom: 8,
  },
  showMoreText: {
    fontSize: 16,
    color: "#007AFF",
    fontWeight: "500",
  },
  bottomSpacing: {
    height: 120,
  },
});
