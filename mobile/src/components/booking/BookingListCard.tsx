import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Booking } from "@vacation-rental/shared-types";

interface BookingListCardProps {
  booking: Booking;
  onPress: () => void;
  onCancel?: () => void;
  onModify?: () => void;
  onContactHost?: () => void;
}

export const BookingListCard: React.FC<BookingListCardProps> = ({
  booking,
  onPress,
  onCancel,
  onModify,
  onContactHost,
}) => {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "confirmed":
        return "checkmark-circle";
      case "pending":
        return "time";
      case "cancelled":
        return "close-circle";
      case "completed":
        return "checkmark-done-circle";
      default:
        return "help-circle";
    }
  };

  const isUpcoming = () => {
    const checkIn = new Date(booking.check_in);
    const now = new Date();
    return checkIn > now && booking.status !== "cancelled";
  };

  const isCurrent = () => {
    const checkIn = new Date(booking.check_in);
    const checkOut = new Date(booking.check_out);
    const now = new Date();
    return checkIn <= now && checkOut >= now && booking.status === "confirmed";
  };

  const canCancel = () => {
    return isUpcoming() && booking.status === "confirmed";
  };

  const canModify = () => {
    return isUpcoming() && booking.status === "confirmed";
  };

  const getDaysUntilCheckIn = () => {
    const checkIn = new Date(booking.check_in);
    const now = new Date();
    const diffTime = checkIn.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const renderStatusBadge = () => {
    const statusColor = getStatusColor(booking.status);
    const statusIcon = getStatusIcon(booking.status);

    return (
      <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
        <Ionicons
          name={statusIcon as keyof typeof Ionicons.glyphMap}
          size={12}
          color="#fff"
        />
        <Text style={styles.statusText}>
          {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
        </Text>
      </View>
    );
  };

  const renderTimeInfo = () => {
    if (isCurrent()) {
      return (
        <View style={styles.timeInfo}>
          <Ionicons name="home" size={14} color="#34C759" />
          <Text style={[styles.timeText, { color: "#34C759" }]}>
            Currently staying
          </Text>
        </View>
      );
    }

    if (isUpcoming()) {
      const days = getDaysUntilCheckIn();
      return (
        <View style={styles.timeInfo}>
          <Ionicons name="calendar" size={14} color="#007AFF" />
          <Text style={[styles.timeText, { color: "#007AFF" }]}>
            {days === 1 ? "Tomorrow" : `In ${days} days`}
          </Text>
        </View>
      );
    }

    return null;
  };

  return (
    <TouchableOpacity style={styles.container} onPress={onPress}>
      <View style={styles.card}>
        {/* Property Image */}
        <View style={styles.imageContainer}>
          {booking.property?.images?.[0] ? (
            <Image
              source={{ uri: booking.property.images[0] }}
              style={styles.propertyImage}
              resizeMode="cover"
              alt={`${booking.property?.title || "Property"} image`}
            />
          ) : (
            <View style={styles.placeholderImage}>
              <Ionicons name="home-outline" size={32} color="#ccc" />
            </View>
          )}
          {renderStatusBadge()}
        </View>

        {/* Booking Info */}
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.propertyTitle} numberOfLines={2}>
              {booking.property?.title || "Property"}
            </Text>
            {renderTimeInfo()}
          </View>

          <View style={styles.location}>
            <Ionicons name="location-outline" size={14} color="#666" />
            <Text style={styles.locationText}>
              {booking.property?.city}, {booking.property?.state}
            </Text>
          </View>

          <View style={styles.dates}>
            <Text style={styles.dateText}>
              {formatDate(booking.check_in)} - {formatDate(booking.check_out)}
            </Text>
            <Text style={styles.guestText}>
              {booking.guests} guest{booking.guests !== 1 ? "s" : ""}
            </Text>
          </View>

          <View style={styles.footer}>
            <Text style={styles.price}>{formatPrice(booking.total_price)}</Text>
            <Text style={styles.bookingId}>#{booking.id.slice(-6)}</Text>
          </View>

          {/* Action Buttons */}
          {(canCancel() || canModify() || onContactHost) && (
            <View style={styles.actions}>
              {onContactHost && (
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={(e) => {
                    e.stopPropagation();
                    onContactHost();
                  }}
                >
                  <Ionicons
                    name="chatbubble-outline"
                    size={16}
                    color="#007AFF"
                  />
                  <Text style={styles.actionButtonText}>Message</Text>
                </TouchableOpacity>
              )}

              {canModify() && onModify && (
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={(e) => {
                    e.stopPropagation();
                    onModify();
                  }}
                >
                  <Ionicons name="create-outline" size={16} color="#007AFF" />
                  <Text style={styles.actionButtonText}>Modify</Text>
                </TouchableOpacity>
              )}

              {canCancel() && onCancel && (
                <TouchableOpacity
                  style={[styles.actionButton, styles.cancelButton]}
                  onPress={(e) => {
                    e.stopPropagation();
                    onCancel();
                  }}
                >
                  <Ionicons name="close-outline" size={16} color="#FF3B30" />
                  <Text
                    style={[styles.actionButtonText, styles.cancelButtonText]}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    overflow: "hidden",
  },
  imageContainer: {
    position: "relative",
    height: 120,
  },
  propertyImage: {
    width: "100%",
    height: "100%",
  },
  placeholderImage: {
    width: "100%",
    height: "100%",
    backgroundColor: "#f0f0f0",
    alignItems: "center",
    justifyContent: "center",
  },
  statusBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 4,
  },
  content: {
    padding: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  propertyTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginRight: 8,
  },
  timeInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  timeText: {
    fontSize: 12,
    fontWeight: "500",
    marginLeft: 4,
  },
  location: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  locationText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 4,
  },
  dates: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  dateText: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
  },
  guestText: {
    fontSize: 14,
    color: "#666",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  price: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
  },
  bookingId: {
    fontSize: 12,
    color: "#666",
    fontFamily: "monospace",
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: "#f0f8ff",
    borderWidth: 1,
    borderColor: "#007AFF",
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#007AFF",
    marginLeft: 4,
  },
  cancelButton: {
    backgroundColor: "#fff5f5",
    borderColor: "#FF3B30",
  },
  cancelButtonText: {
    color: "#FF3B30",
  },
});
