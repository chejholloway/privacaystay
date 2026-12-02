import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Share,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { Booking } from "@vacation-rental/shared-types";
import log from "../../utils/logger";

type BookingConfirmationRouteProp = RouteProp<
  { BookingConfirmation: { booking: Booking } },
  "BookingConfirmation"
>;

export const BookingConfirmationScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<BookingConfirmationRouteProp>();
  const { booking } = route.params;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const _formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const handleShare = async () => {
    try {
      const message = `🎉 Booking Confirmed!\n\n${booking.property?.title}\n${formatDate(booking.check_in)} - ${formatDate(booking.check_out)}\nBooking ID: ${booking.id}`;

      await Share.share({
        message,
        title: "Booking Confirmation",
      });
    } catch (error) {
      log.error("Share error:", error);
    }
  };

  const handleViewBooking = () => {
    // Navigate to booking details screen
    (navigation as any).navigate("BookingDetails", {
      bookingId: booking.id,
    });
  };

  const handleContactHost = () => {
    // Navigate to messages screen with host
    (navigation as any).navigate("Messages", {
      conversationId: `booking-${booking.id}`,
      recipientId: booking.property?.host_id,
    });
  };

  const handleBackToHome = () => {
    // Navigate back to main screen
    (navigation as any).navigate("Main");
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Success Header */}
        <View style={styles.successHeader}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark-circle" size={80} color="#34C759" />
          </View>
          <Text style={styles.successTitle}>Booking Confirmed!</Text>
          <Text style={styles.successSubtitle}>
            Your reservation has been confirmed and you'll receive an email
            shortly.
          </Text>
        </View>

        {/* Booking Details Card */}
        <View style={styles.bookingCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Booking Details</Text>
            <TouchableOpacity onPress={handleShare}>
              <Ionicons name="share-outline" size={24} color="#007AFF" />
            </TouchableOpacity>
          </View>

          {/* Property Info */}
          <View style={styles.propertySection}>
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

          {/* Booking Info */}
          <View style={styles.bookingInfo}>
            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Check-in</Text>
                <Text style={styles.infoValue}>
                  {formatDate(booking.check_in)}
                </Text>
                <Text style={styles.infoSubvalue}>After 3:00 PM</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Check-out</Text>
                <Text style={styles.infoValue}>
                  {formatDate(booking.check_out)}
                </Text>
                <Text style={styles.infoSubvalue}>Before 11:00 AM</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Guests</Text>
                <Text style={styles.infoValue}>
                  {booking.guests} guest{booking.guests !== 1 ? "s" : ""}
                </Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Total Price</Text>
                <Text style={styles.infoValue}>
                  {formatPrice(booking.total_price)}
                </Text>
              </View>
            </View>

            <View style={styles.bookingIdSection}>
              <Text style={styles.infoLabel}>Booking ID</Text>
              <Text style={styles.bookingId}>{booking.id}</Text>
            </View>
          </View>
        </View>

        {/* Next Steps */}
        <View style={styles.nextStepsCard}>
          <Text style={styles.cardTitle}>What's Next?</Text>

          <View style={styles.stepsList}>
            <View style={styles.step}>
              <View style={styles.stepIcon}>
                <Ionicons name="mail-outline" size={20} color="#007AFF" />
              </View>
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>Check your email</Text>
                <Text style={styles.stepDescription}>
                  We've sent you a confirmation email with all the details
                </Text>
              </View>
            </View>

            <View style={styles.step}>
              <View style={styles.stepIcon}>
                <Ionicons name="chatbubble-outline" size={20} color="#007AFF" />
              </View>
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>Contact your host</Text>
                <Text style={styles.stepDescription}>
                  Get in touch with any questions about your stay
                </Text>
              </View>
            </View>

            <View style={styles.step}>
              <View style={styles.stepIcon}>
                <Ionicons name="calendar-outline" size={20} color="#007AFF" />
              </View>
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>Prepare for your trip</Text>
                <Text style={styles.stepDescription}>
                  Check-in instructions will be available 24 hours before
                  arrival
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsCard}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleViewBooking}
          >
            <Ionicons name="document-text-outline" size={20} color="#fff" />
            <Text style={styles.primaryButtonText}>View Booking Details</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleContactHost}
          >
            <Ionicons name="chatbubble-outline" size={20} color="#007AFF" />
            <Text style={styles.secondaryButtonText}>Contact Host</Text>
          </TouchableOpacity>
        </View>

        {/* Support */}
        <View style={styles.supportCard}>
          <Text style={styles.supportTitle}>Need Help?</Text>
          <Text style={styles.supportText}>
            Our customer support team is available 24/7 to assist you with any
            questions.
          </Text>
          <TouchableOpacity style={styles.supportButton}>
            <Ionicons name="help-circle-outline" size={20} color="#007AFF" />
            <Text style={styles.supportButtonText}>Contact Support</Text>
          </TouchableOpacity>
        </View>

        {/* Bottom spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.homeButton} onPress={handleBackToHome}>
          <Ionicons name="home-outline" size={20} color="#fff" />
          <Text style={styles.homeButtonText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f8f8",
  },
  content: {
    flex: 1,
  },
  successHeader: {
    alignItems: "center",
    paddingVertical: 40,
    paddingHorizontal: 20,
    backgroundColor: "#fff",
  },
  successIcon: {
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: "#333",
    marginBottom: 8,
    textAlign: "center",
  },
  successSubtitle: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    lineHeight: 22,
  },
  bookingCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#333",
  },
  propertySection: {
    marginBottom: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  propertyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  propertyLocation: {
    flexDirection: "row",
    alignItems: "center",
  },
  locationText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 4,
  },
  bookingInfo: {
    gap: 16,
  },
  infoRow: {
    flexDirection: "row",
    gap: 20,
  },
  infoItem: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666",
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 2,
  },
  infoSubvalue: {
    fontSize: 12,
    color: "#666",
  },
  bookingIdSection: {
    marginTop: 8,
  },
  bookingId: {
    fontSize: 14,
    fontFamily: "monospace",
    color: "#333",
    backgroundColor: "#f8f8f8",
    padding: 8,
    borderRadius: 4,
  },
  nextStepsCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  stepsList: {
    marginTop: 16,
    gap: 20,
  },
  step: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  stepIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f0f8ff",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  stepDescription: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
  },
  actionsCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 20,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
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
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f0f8ff",
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: "#007AFF",
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#007AFF",
    marginLeft: 8,
  },
  supportCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  supportTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  supportText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 16,
  },
  supportButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  supportButtonText: {
    fontSize: 14,
    color: "#007AFF",
    marginLeft: 4,
  },
  bottomSpacing: {
    height: 100,
  },
  bottomNav: {
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 34,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  homeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#007AFF",
    borderRadius: 12,
    paddingVertical: 16,
  },
  homeButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 8,
  },
});
