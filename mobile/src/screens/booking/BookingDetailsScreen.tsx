import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { Booking } from "@vacation-rental/shared-types";
import { ApiClient } from "@vacation-rental/api-client";
import { ImageGallery } from "../../components/property/ImageGallery";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { EmptyState } from "../../components/common/EmptyState";
import log from "../../utils/logger";

type BookingDetailsRouteProp = RouteProp<
  { BookingDetails: { bookingId: string } },
  "BookingDetails"
>;

export const BookingDetailsScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<BookingDetailsRouteProp>();
  const { bookingId } = route.params;

  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialize API client
  const apiClient = new ApiClient({
    baseUrl: __DEV__ ? "http://localhost:3000" : "https://your-api-domain.com",
    getAuthToken: async () => {
      return "your-auth-token";
    },
  });

  const loadBookingDetails = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const bookingData = (await apiClient.getBooking(bookingId)) as Booking;
      setBooking(bookingData);
    } catch (error) {
      log.error("Failed to load booking details:", error);
      setError(
        error instanceof Error
          ? error.message
          : "Failed to load booking details"
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBookingDetails();
  }, [bookingId]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  // Removed unused formatTime function

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
        return "#34C759";
      case "pending":
        return "#FF9500";
      case "cancelled":
        return "#FF3B30";
      case "completed":
        return "#007AFF";
      default:
        return "#666";
    }
  };

  const isUpcoming = () => {
    if (!booking) return false;
    const checkIn = new Date(booking.check_in);
    const now = new Date();
    return checkIn > now && booking.status !== "cancelled";
  };

  const isCurrent = () => {
    if (!booking) return false;
    const checkIn = new Date(booking.check_in);
    const checkOut = new Date(booking.check_out);
    const now = new Date();
    return checkIn <= now && checkOut >= now && booking.status === "confirmed";
  };

  const canCancel = () => {
    return isUpcoming() && booking?.status === "confirmed";
  };

  const canModify = () => {
    return isUpcoming() && booking?.status === "confirmed";
  };

  const handleShare = async () => {
    if (!booking) return;

    try {
      const message = `My booking at ${booking.property?.title}\n${formatDate(booking.check_in)} - ${formatDate(booking.check_out)}\nBooking ID: ${booking.id}`;

      await Share.share({
        message,
        title: "Booking Details",
      });
    } catch (error) {
      log.error("Share error:", error);
    }
  };

  const handleCancelBooking = () => {
    Alert.alert(
      "Cancel Booking",
      "Are you sure you want to cancel this booking? This action cannot be undone and cancellation fees may apply.",
      [
        { text: "Keep Booking", style: "cancel" },
        {
          text: "Cancel Booking",
          style: "destructive",
          onPress: confirmCancelBooking,
        },
      ]
    );
  };

  const confirmCancelBooking = async () => {
    if (!booking) return;

    try {
      await apiClient.cancelBooking(booking.id, "Cancelled by guest");
      setBooking({ ...booking, status: "cancelled" });
      Alert.alert(
        "Booking Cancelled",
        "Your booking has been cancelled successfully."
      );
    } catch (error) {
      log.error("Failed to cancel booking:", error);
      Alert.alert(
        "Cancellation Failed",
        error instanceof Error
          ? error.message
          : "Failed to cancel booking. Please try again."
      );
    }
  };

  const handleModifyBooking = () => {
    (
      navigation as unknown as {
        navigate: (screen: string, params?: unknown) => void;
      }
    ).navigate("BookingModify", {
      bookingId: booking?.id,
    });
  };

  const handleContactHost = () => {
    (
      navigation as unknown as {
        navigate: (screen: string, params?: unknown) => void;
      }
    ).navigate("Messages", {
      conversationId: `booking-${booking?.id}`,
      recipientId: booking?.property?.host_id,
    });
  };

  const handleCallHost = () => {
    // In a real app, this would get the host's phone number
    const phoneNumber = "tel:+1234567890";
    Linking.openURL(phoneNumber);
  };

  const handleCheckIn = () => {
    (
      navigation as unknown as {
        navigate: (screen: string, params?: unknown) => void;
      }
    ).navigate("CheckIn", {
      bookingId: booking?.id,
    });
  };

  const handleGetDirections = () => {
    if (!booking?.property?.latitude || !booking?.property?.longitude) return;

    const url = `https://maps.google.com/?q=${booking.property.latitude},${booking.property.longitude}`;
    Linking.openURL(url);
  };

  if (isLoading) {
    return <LoadingSpinner message="Loading booking details..." />;
  }

  if (error || !booking) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Booking Details</Text>
          <View style={styles.placeholder} />
        </View>
        <EmptyState
          icon="alert-circle"
          title="Unable to Load Booking"
          message={error || "Booking not found"}
          actionText="Try Again"
          onAction={loadBookingDetails}
        />
      </SafeAreaView>
    );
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
        <Text style={styles.headerTitle}>Booking Details</Text>
        <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
          <Ionicons name="share-outline" size={24} color="#007AFF" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Status Banner */}
        <View
          style={[
            styles.statusBanner,
            { backgroundColor: getStatusColor(booking.status) },
          ]}
        >
          <Text style={styles.statusText}>
            {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
          </Text>
          {isCurrent() && (
            <Text style={styles.statusSubtext}>
              You&rsquo;re currently staying here
            </Text>
          )}
        </View>

        {/* Property Images */}
        {booking.property?.images && booking.property.images.length > 0 && (
          <View style={styles.imageSection}>
            <ImageGallery images={booking.property.images} />
          </View>
        )}

        {/* Property Info */}
        <View style={styles.section}>
          <Text style={styles.propertyTitle}>
            {booking.property?.title || "Property"}
          </Text>
          <View style={styles.propertyLocation}>
            <Ionicons name="location-outline" size={16} color="#666" />
            <Text style={styles.locationText}>
              {booking.property?.city}, {booking.property?.state}
            </Text>
          </View>
        </View>

        {/* Booking Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Booking Information</Text>

          <View style={styles.detailsGrid}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Check-in</Text>
              <Text style={styles.detailValue}>
                {formatDate(booking.check_in)}
              </Text>
              <Text style={styles.detailSubvalue}>After 3:00 PM</Text>
            </View>

            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Check-out</Text>
              <Text style={styles.detailValue}>
                {formatDate(booking.check_out)}
              </Text>
              <Text style={styles.detailSubvalue}>Before 11:00 AM</Text>
            </View>

            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Guests</Text>
              <Text style={styles.detailValue}>
                {booking.guests} guest{booking.guests !== 1 ? "s" : ""}
              </Text>
            </View>

            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Total Price</Text>
              <Text style={styles.detailValue}>
                {formatPrice(booking.total_price)}
              </Text>
            </View>
          </View>

          <View style={styles.bookingIdContainer}>
            <Text style={styles.detailLabel}>Booking ID</Text>
            <Text style={styles.bookingId}>{booking.id}</Text>
          </View>
        </View>

        {/* Special Requests */}
        {booking.special_requests && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Special Requests</Text>
            <Text style={styles.specialRequests}>
              {booking.special_requests}
            </Text>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>

          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.quickAction}
              onPress={handleContactHost}
            >
              <Ionicons name="chatbubble-outline" size={24} color="#007AFF" />
              <Text style={styles.quickActionText}>Message Host</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickAction}
              onPress={handleCallHost}
            >
              <Ionicons name="call-outline" size={24} color="#007AFF" />
              <Text style={styles.quickActionText}>Call Host</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickAction}
              onPress={handleGetDirections}
            >
              <Ionicons name="navigate-outline" size={24} color="#007AFF" />
              <Text style={styles.quickActionText}>Directions</Text>
            </TouchableOpacity>

            {isCurrent() && (
              <TouchableOpacity
                style={styles.quickAction}
                onPress={handleCheckIn}
              >
                <Ionicons name="key-outline" size={24} color="#007AFF" />
                <Text style={styles.quickActionText}>Check-in Info</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsSection}>
          {canModify() && (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleModifyBooking}
            >
              <Ionicons name="create-outline" size={20} color="#fff" />
              <Text style={styles.primaryButtonText}>Modify Booking</Text>
            </TouchableOpacity>
          )}

          {canCancel() && (
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancelBooking}
            >
              <Ionicons name="close-outline" size={20} color="#FF3B30" />
              <Text style={styles.cancelButtonText}>Cancel Booking</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Bottom spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f8f8",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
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
  shareButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f8f8f8",
    alignItems: "center",
    justifyContent: "center",
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  statusBanner: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  statusText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
  statusSubtext: {
    fontSize: 14,
    color: "#fff",
    opacity: 0.9,
    marginTop: 2,
  },
  imageSection: {
    height: 200,
  },
  section: {
    backgroundColor: "#fff",
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  propertyTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#333",
    marginBottom: 8,
  },
  propertyLocation: {
    flexDirection: "row",
    alignItems: "center",
  },
  locationText: {
    fontSize: 16,
    color: "#666",
    marginLeft: 4,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#333",
    marginBottom: 16,
  },
  detailsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    marginBottom: 20,
  },
  detailItem: {
    flex: 1,
    minWidth: "45%",
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666",
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 2,
  },
  detailSubvalue: {
    fontSize: 12,
    color: "#666",
  },
  bookingIdContainer: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  bookingId: {
    fontSize: 14,
    fontFamily: "monospace",
    color: "#333",
    backgroundColor: "#f8f8f8",
    padding: 8,
    borderRadius: 4,
  },
  specialRequests: {
    fontSize: 16,
    color: "#333",
    lineHeight: 24,
  },
  quickActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  quickAction: {
    flex: 1,
    minWidth: "45%",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 12,
    backgroundColor: "#f8f8f8",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#007AFF",
    marginTop: 8,
    textAlign: "center",
  },
  actionsSection: {
    backgroundColor: "#fff",
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 20,
    gap: 12,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#007AFF",
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 8,
  },
  cancelButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: "#FF3B30",
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FF3B30",
    marginLeft: 8,
  },
  bottomSpacing: {
    height: 20,
  },
});
