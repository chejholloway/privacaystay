import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface BookingButtonProps {
  isValid: boolean;
  totalPrice?: number;
  onPress: () => void;
  loading?: boolean;
  buttonText?: string;
}

export const BookingButton: React.FC<BookingButtonProps> = ({
  isValid,
  totalPrice,
  onPress,
  loading = false,
  buttonText,
}) => {
  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getButtonText = () => {
    if (buttonText) return buttonText;
    if (loading) return "Processing...";
    if (!isValid) return "Complete booking details";
    if (totalPrice) return `Reserve - ${formatPrice(totalPrice)}`;
    return "Continue to payment";
  };

  const getButtonIcon = () => {
    if (loading) return null;
    if (!isValid) return "alert-circle-outline";
    return "card-outline";
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[
          styles.button,
          !isValid && styles.buttonDisabled,
          loading && styles.buttonLoading,
        ]}
        onPress={onPress}
        disabled={!isValid || loading}
        activeOpacity={0.8}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <>
            {getButtonIcon() && (
              <Ionicons
                name={getButtonIcon() as any}
                size={20}
                color="#fff"
                style={styles.buttonIcon}
              />
            )}
            <Text
              style={[styles.buttonText, !isValid && styles.buttonTextDisabled]}
            >
              {getButtonText()}
            </Text>
          </>
        )}
      </TouchableOpacity>

      {/* Security notice */}
      <View style={styles.securityNotice}>
        <Ionicons name="shield-checkmark" size={16} color="#007AFF" />
        <Text style={styles.securityText}>
          Secure payment • No charges until confirmed
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 34, // Safe area padding
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  button: {
    backgroundColor: "#007AFF",
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#007AFF",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonDisabled: {
    backgroundColor: "#ccc",
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonLoading: {
    backgroundColor: "#007AFF",
    opacity: 0.8,
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
    textAlign: "center",
  },
  buttonTextDisabled: {
    color: "#999",
  },
  securityNotice: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  securityText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 6,
  },
});
