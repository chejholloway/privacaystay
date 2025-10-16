import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { PriceBreakdown } from "../../components/booking/PriceBreakdown";
import { BookingButton } from "../../components/booking/BookingButton";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { ApiClient } from "@vacation-rental/api-client";
import { useAuth } from "../../hooks/useAuth";
import log from "../../utils/logger";

interface BookingData {
  property: any;
  checkInDate: string;
  checkOutDate: string;
  guests: number;
  adults: number;
  children: number;
  infants: number;
  pets: number;
  specialRequests: string;
  priceBreakdown: any;
}

type BookingPaymentRouteProp = RouteProp<
  { BookingPayment: { bookingData: BookingData } },
  "BookingPayment"
>;

export const BookingPaymentScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<BookingPaymentRouteProp>();
  const { bookingData } = route.params;
  const { user } = useAuth();

  const [isLoading, setIsLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"card" | "paypal">("card");
  const [cardDetails, setCardDetails] = useState({
    number: "",
    expiry: "",
    cvv: "",
    name: "",
  });
  const [billingAddress, setBillingAddress] = useState({
    address: "",
    city: "",
    state: "",
    zipCode: "",
    country: "US",
  });
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const handlePayment = async () => {
    if (!agreedToTerms) {
      Alert.alert(
        "Terms Required",
        "Please agree to the terms and conditions to continue."
      );
      return;
    }

    if (paymentMethod === "card" && !validateCardDetails()) {
      Alert.alert(
        "Invalid Card Details",
        "Please check your card information and try again."
      );
      return;
    }

    setIsLoading(true);

    try {
      // Create booking
      const apiClient = new ApiClient({
        baseUrl: __DEV__
          ? "http://localhost:3000"
          : "https://your-api-domain.com",
        getAuthToken: async () => {
          // Get token from auth service
          return "your-auth-token";
        },
      });

      const bookingParams = {
        property_id: bookingData.property.id,
        check_in: bookingData.checkInDate,
        check_out: bookingData.checkOutDate,
        guests: bookingData.guests,
        special_requests: bookingData.specialRequests,
      };

      const booking = await apiClient.createBooking(bookingParams);

      // Process payment
      const paymentData = {
        payment_method: paymentMethod,
        card_details: paymentMethod === "card" ? cardDetails : undefined,
        billing_address: billingAddress,
        amount: bookingData.priceBreakdown.totalPrice,
      };

      const paymentResult = await apiClient.processPayment(
        booking.id,
        paymentData
      );

      if (paymentResult.success) {
        // Navigate to confirmation screen
        navigation.navigate(
          "BookingConfirmation" as never,
          {
            booking: {
              ...booking,
              payment_intent_id: paymentResult.payment_intent_id,
            },
          } as never
        );
      } else {
        throw new Error(paymentResult.error || "Payment failed");
      }
    } catch (error) {
      log.error("Payment error:", error);
      Alert.alert(
        "Payment Failed",
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const validateCardDetails = () => {
    const { number, expiry, cvv, name } = cardDetails;

    // Basic validation
    if (!number || number.replace(/\s/g, "").length < 13) return false;
    if (!expiry || !/^\d{2}\/\d{2}$/.test(expiry)) return false;
    if (!cvv || cvv.length < 3) return false;
    if (!name.trim()) return false;

    return true;
  };

  const formatCardNumber = (text: string) => {
    const cleaned = text.replace(/\s/g, "");
    const match = cleaned.match(/.{1,4}/g);
    return match ? match.join(" ") : cleaned;
  };

  const formatExpiry = (text: string) => {
    const cleaned = text.replace(/\D/g, "");
    if (cleaned.length >= 2) {
      return cleaned.substring(0, 2) + "/" + cleaned.substring(2, 4);
    }
    return cleaned;
  };

  if (isLoading) {
    return <LoadingSpinner message="Processing payment..." />;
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
        <Text style={styles.headerTitle}>Payment</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Booking Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Booking Summary</Text>
          <View style={styles.bookingSummary}>
            <Text style={styles.propertyTitle}>
              {bookingData.property.title}
            </Text>
            <Text style={styles.bookingDates}>
              {formatDate(bookingData.checkInDate)} -{" "}
              {formatDate(bookingData.checkOutDate)}
            </Text>
            <Text style={styles.bookingGuests}>
              {bookingData.guests} guest{bookingData.guests !== 1 ? "s" : ""}
            </Text>
          </View>
        </View>

        {/* Price Breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Price Details</Text>
          <PriceBreakdown
            breakdown={bookingData.priceBreakdown}
            showDetails={true}
          />
        </View>

        {/* Payment Method */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Method</Text>

          <View style={styles.paymentMethods}>
            <TouchableOpacity
              style={[
                styles.paymentMethod,
                paymentMethod === "card" && styles.paymentMethodActive,
              ]}
              onPress={() => setPaymentMethod("card")}
            >
              <Ionicons name="card-outline" size={24} color="#333" />
              <Text style={styles.paymentMethodText}>Credit/Debit Card</Text>
              <View style={styles.paymentMethodRadio}>
                {paymentMethod === "card" && (
                  <View style={styles.paymentMethodRadioActive} />
                )}
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.paymentMethod,
                paymentMethod === "paypal" && styles.paymentMethodActive,
              ]}
              onPress={() => setPaymentMethod("paypal")}
            >
              <Ionicons name="logo-paypal" size={24} color="#003087" />
              <Text style={styles.paymentMethodText}>PayPal</Text>
              <View style={styles.paymentMethodRadio}>
                {paymentMethod === "paypal" && (
                  <View style={styles.paymentMethodRadioActive} />
                )}
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Card Details */}
        {paymentMethod === "card" && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Card Details</Text>

            <View style={styles.cardForm}>
              <TextInput
                style={styles.input}
                placeholder="Card number"
                value={cardDetails.number}
                onChangeText={(text) =>
                  setCardDetails({
                    ...cardDetails,
                    number: formatCardNumber(text),
                  })
                }
                keyboardType="numeric"
                maxLength={19}
              />

              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, styles.inputHalf]}
                  placeholder="MM/YY"
                  value={cardDetails.expiry}
                  onChangeText={(text) =>
                    setCardDetails({
                      ...cardDetails,
                      expiry: formatExpiry(text),
                    })
                  }
                  keyboardType="numeric"
                  maxLength={5}
                />

                <TextInput
                  style={[styles.input, styles.inputHalf]}
                  placeholder="CVV"
                  value={cardDetails.cvv}
                  onChangeText={(text) =>
                    setCardDetails({
                      ...cardDetails,
                      cvv: text.replace(/\D/g, ""),
                    })
                  }
                  keyboardType="numeric"
                  maxLength={4}
                  secureTextEntry
                />
              </View>

              <TextInput
                style={styles.input}
                placeholder="Cardholder name"
                value={cardDetails.name}
                onChangeText={(text) =>
                  setCardDetails({ ...cardDetails, name: text })
                }
                autoCapitalize="words"
              />
            </View>
          </View>
        )}

        {/* Terms and Conditions */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.termsContainer}
            onPress={() => setAgreedToTerms(!agreedToTerms)}
          >
            <View
              style={[styles.checkbox, agreedToTerms && styles.checkboxActive]}
            >
              {agreedToTerms && (
                <Ionicons name="checkmark" size={16} color="#fff" />
              )}
            </View>
            <Text style={styles.termsText}>
              I agree to the{" "}
              <Text style={styles.termsLink}>Terms of Service</Text> and{" "}
              <Text style={styles.termsLink}>Privacy Policy</Text>
            </Text>
          </TouchableOpacity>
        </View>

        {/* Security Notice */}
        <View style={styles.securityNotice}>
          <Ionicons name="shield-checkmark" size={20} color="#007AFF" />
          <Text style={styles.securityText}>
            Your payment information is encrypted and secure
          </Text>
        </View>

        {/* Bottom spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Payment Button */}
      <BookingButton
        isValid={
          agreedToTerms && (paymentMethod === "paypal" || validateCardDetails())
        }
        totalPrice={bookingData.priceBreakdown.totalPrice}
        onPress={handlePayment}
        loading={isLoading}
        buttonText={`Pay ${new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          minimumFractionDigits: 0,
        }).format(bookingData.priceBreakdown.totalPrice)}`}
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
  section: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
  },
  bookingSummary: {
    backgroundColor: "#f8f8f8",
    borderRadius: 8,
    padding: 16,
  },
  propertyTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  bookingDates: {
    fontSize: 14,
    color: "#666",
    marginBottom: 2,
  },
  bookingGuests: {
    fontSize: 14,
    color: "#666",
  },
  paymentMethods: {
    gap: 12,
  },
  paymentMethod: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#f8f8f8",
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "transparent",
  },
  paymentMethodActive: {
    borderColor: "#007AFF",
    backgroundColor: "#f0f8ff",
  },
  paymentMethodText: {
    flex: 1,
    fontSize: 16,
    fontWeight: "500",
    color: "#333",
    marginLeft: 12,
  },
  paymentMethodRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#ccc",
    alignItems: "center",
    justifyContent: "center",
  },
  paymentMethodRadioActive: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#007AFF",
  },
  cardForm: {
    gap: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: "#fff",
  },
  inputRow: {
    flexDirection: "row",
    gap: 12,
  },
  inputHalf: {
    flex: 1,
  },
  termsContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: "#ccc",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    marginTop: 2,
  },
  checkboxActive: {
    backgroundColor: "#007AFF",
    borderColor: "#007AFF",
  },
  termsText: {
    flex: 1,
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
  },
  termsLink: {
    color: "#007AFF",
    textDecorationLine: "underline",
  },
  securityNotice: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  securityText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 8,
  },
  bottomSpacing: {
    height: 100,
  },
});
