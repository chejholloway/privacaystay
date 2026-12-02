import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { DateSelector } from "../../components/booking/DateSelector";
import { GuestSelector } from "../../components/booking/GuestSelector";
import { PriceBreakdown } from "../../components/booking/PriceBreakdown";
import { BookingButton } from "../../components/booking/BookingButton";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { useAuth } from "../../hooks/useAuth";
import { Property } from "../../types";
import log from "../../utils/logger";

type BookingScreenRouteProp = RouteProp<
  { Booking: { property: Property } },
  "Booking"
>;

export const BookingScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<BookingScreenRouteProp>();
  const { property } = route.params;
  const { user } = useAuth();

  const [checkInDate, setCheckInDate] = useState<Date | null>(null);
  const [checkOutDate, setCheckOutDate] = useState<Date | null>(null);
  const [guests, setGuests] = useState({
    adults: 1,
    children: 0,
    infants: 0,
    pets: 0,
  });
  const [specialRequests, _setSpecialRequests] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [priceBreakdown, setPriceBreakdown] = useState<any>(null);

  const totalGuests = guests.adults + guests.children;

  // Calculate price breakdown when dates or guests change
  useEffect(() => {
    if (checkInDate && checkOutDate) {
      calculatePricing();
    }
  }, [checkInDate, checkOutDate, guests]);

  const calculatePricing = () => {
    if (!checkInDate || !checkOutDate) return;

    const nights = Math.ceil(
      (checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    const baseTotal = nights * property.price_per_night;
    const cleaningFee = 50; // This would come from property data
    const serviceFee = Math.round(baseTotal * 0.14); // 14% service fee
    const taxes = Math.round((baseTotal + serviceFee) * 0.08); // 8% taxes
    const totalPrice = baseTotal + cleaningFee + serviceFee + taxes;

    setPriceBreakdown({
      nights,
      baseTotal,
      cleaningFee,
      serviceFee,
      taxes,
      totalPrice,
      pricePerNight: property.price_per_night,
    });
  };

  const handleBooking = async () => {
    if (!user) {
      Alert.alert("Login Required", "Please log in to make a booking.", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Login",
          onPress: () => (navigation as any).navigate("Auth"),
        },
      ]);
      return;
    }

    if (!checkInDate || !checkOutDate) {
      Alert.alert(
        "Missing Dates",
        "Please select check-in and check-out dates."
      );
      return;
    }

    if (totalGuests > property.max_guests) {
      Alert.alert(
        "Too Many Guests",
        `This property can accommodate up to ${property.max_guests} guests.`
      );
      return;
    }

    if (totalGuests === 0) {
      Alert.alert("No Guests", "Please select at least one adult guest.");
      return;
    }

    setIsLoading(true);

    try {
      // Navigate to payment screen with booking details
      (navigation as any).navigate("BookingPayment", {
        bookingData: {
          property,
          checkInDate: checkInDate.toISOString(),
          checkOutDate: checkOutDate.toISOString(),
          guests: totalGuests,
          adults: guests.adults,
          children: guests.children,
          infants: guests.infants,
          pets: guests.pets,
          specialRequests,
          priceBreakdown,
        },
      });
    } catch (error) {
      log.error("Booking navigation error:", error);
      Alert.alert("Error", "Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const isBookingValid = () => {
    return (
      checkInDate &&
      checkOutDate &&
      totalGuests > 0 &&
      totalGuests <= property.max_guests &&
      priceBreakdown
    );
  };

  if (isLoading) {
    return <LoadingSpinner message="Processing booking..." />;
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Book Your Stay</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Property Summary */}
        <View style={styles.propertySection}>
          <Text style={styles.propertyTitle}>{property.title}</Text>
          <View style={styles.propertyDetails}>
            <Ionicons name="location-outline" size={16} color="#666" />
            <Text style={styles.propertyLocation}>
              {property.city}, {property.state}
            </Text>
          </View>
          <View style={styles.propertyMeta}>
            <Text style={styles.propertyPrice}>
              ${property.price_per_night}/night
            </Text>
            <View style={styles.propertyRating}>
              <Ionicons name="star" size={14} color="#FFD700" />
              <Text style={styles.ratingText}>
                {property.average_rating || "New"}
              </Text>
            </View>
          </View>
        </View>

        {/* Date Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>When</Text>
          <DateSelector
            checkInDate={checkInDate}
            checkOutDate={checkOutDate}
            onCheckInChange={setCheckInDate}
            onCheckOutChange={setCheckOutDate}
            minDate={new Date()}
          />
        </View>

        {/* Guest Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Who</Text>
          <GuestSelector
            guests={guests}
            onGuestsChange={setGuests}
            maxGuests={property.max_guests}
          />
        </View>

        {/* Special Requests */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Special Requests</Text>
          <Text style={styles.sectionSubtitle}>
            Let the host know if you have any special needs
          </Text>
          <TouchableOpacity
            style={styles.requestsInput}
            onPress={() => {
              // Navigate to special requests screen or show modal
              log.info("Special requests input pressed");
            }}
          >
            <Text
              style={[
                styles.requestsText,
                !specialRequests && styles.requestsPlaceholder,
              ]}
            >
              {specialRequests || "Add special requests (optional)"}
            </Text>
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
        </View>

        {/* Price Breakdown */}
        {priceBreakdown && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Price Details</Text>
            <PriceBreakdown breakdown={priceBreakdown} />
          </View>
        )}

        {/* Booking Policies */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Booking Policies</Text>
          <View style={styles.policyItem}>
            <Ionicons name="calendar-outline" size={20} color="#666" />
            <Text style={styles.policyText}>
              Free cancellation until 24 hours before check-in
            </Text>
          </View>
          <View style={styles.policyItem}>
            <Ionicons name="card-outline" size={20} color="#666" />
            <Text style={styles.policyText}>
              You won't be charged until your booking is confirmed
            </Text>
          </View>
          <View style={styles.policyItem}>
            <Ionicons name="shield-checkmark-outline" size={20} color="#666" />
            <Text style={styles.policyText}>
              Your payment is protected by our secure booking system
            </Text>
          </View>
        </View>

        {/* Bottom spacing for button */}
        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Booking Button */}
      <BookingButton
        isValid={isBookingValid()}
        totalPrice={priceBreakdown?.totalPrice || 0}
        onPress={handleBooking}
        loading={isLoading}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f8f8f8",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  propertySection: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  propertyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  propertyDetails: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  propertyLocation: {
    fontSize: 16,
    color: "#666",
    marginLeft: 4,
  },
  propertyMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  propertyPrice: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  propertyRating: {
    flexDirection: "row",
    alignItems: "center",
  },
  ratingText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 4,
  },
  section: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
  },
  requestsInput: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: "#f8f8f8",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  requestsText: {
    flex: 1,
    fontSize: 16,
    color: "#333",
  },
  requestsPlaceholder: {
    color: "#999",
  },
  policyItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  policyText: {
    flex: 1,
    fontSize: 14,
    color: "#666",
    marginLeft: 12,
    lineHeight: 20,
  },
  bottomSpacing: {
    height: 100,
  },
});
