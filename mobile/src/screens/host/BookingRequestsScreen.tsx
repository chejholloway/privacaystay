import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { hostService } from "../../services/hostService";
import { BookingRequest } from "../../types/host";

export const BookingRequestsScreen: React.FC = () => {
  const navigation = useNavigation();
  const [requests, setRequests] = useState<BookingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<
    "pending" | "accepted" | "declined" | "all"
  >("pending");

  const loadBookingRequests = async () => {
    try {
      const data = await hostService.getBookingRequests(
        filter === "all" ? undefined : filter
      );
      setRequests(data);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to load booking requests:", error);
      Alert.alert("Error", "Failed to load booking requests");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadBookingRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const onRefresh = () => {
    setRefreshing(true);
    loadBookingRequests();
  };

  const handleRequestPress = (request: BookingRequest) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigation as any).navigate("BookingRequestDetails", {
      requestId: request.id,
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const renderRequest = ({ item }: { item: BookingRequest }) => (
    <TouchableOpacity
      style={styles.requestCard}
      onPress={() => handleRequestPress(item)}
    >
      <View style={styles.requestHeader}>
        <View style={styles.guestInfo}>
          <View style={styles.guestAvatar}>
            <Text style={styles.guestInitial}>
              {item.guest?.firstName.charAt(0) || "G"}
            </Text>
          </View>
          <View>
            <Text style={styles.guestName}>
              {item.guest?.firstName} {item.guest?.lastName}
            </Text>
            {item.guest?.verified && (
              <Text style={styles.verifiedBadge}>✓ Verified</Text>
            )}
          </View>
        </View>
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor:
                item.status === "pending"
                  ? "#FFA726"
                  : item.status === "accepted"
                    ? "#66BB6A"
                    : "#EF5350",
            },
          ]}
        >
          <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.propertyInfo}>
        <Text style={styles.propertyTitle}>{item.property?.title}</Text>
      </View>

      <View style={styles.bookingDetails}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Check-in:</Text>
          <Text style={styles.detailValue}>{formatDate(item.checkIn)}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Check-out:</Text>
          <Text style={styles.detailValue}>{formatDate(item.checkOut)}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Guests:</Text>
          <Text style={styles.detailValue}>{item.guests}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Total:</Text>
          <Text style={[styles.detailValue, styles.priceText]}>
            {formatCurrency(item.totalPrice)}
          </Text>
        </View>
      </View>

      {item.message && (
        <View style={styles.messageContainer}>
          <Text style={styles.messageLabel}>Guest Message:</Text>
          <Text style={styles.messageText} numberOfLines={2}>
            {item.message}
          </Text>
        </View>
      )}

      <View style={styles.requestFooter}>
        <Text style={styles.requestTime}>
          Requested {formatDate(item.createdAt)}
        </Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[
            styles.filterTab,
            filter === "pending" && styles.filterTabActive,
          ]}
          onPress={() => setFilter("pending")}
        >
          <Text
            style={[
              styles.filterTabText,
              filter === "pending" && styles.filterTabTextActive,
            ]}
          >
            Pending
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterTab,
            filter === "accepted" && styles.filterTabActive,
          ]}
          onPress={() => setFilter("accepted")}
        >
          <Text
            style={[
              styles.filterTabText,
              filter === "accepted" && styles.filterTabTextActive,
            ]}
          >
            Accepted
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterTab,
            filter === "declined" && styles.filterTabActive,
          ]}
          onPress={() => setFilter("declined")}
        >
          <Text
            style={[
              styles.filterTabText,
              filter === "declined" && styles.filterTabTextActive,
            ]}
          >
            Declined
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, filter === "all" && styles.filterTabActive]}
          onPress={() => setFilter("all")}
        >
          <Text
            style={[
              styles.filterTabText,
              filter === "all" && styles.filterTabTextActive,
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
      </View>

      {/* Requests List */}
      <FlatList
        data={requests}
        renderItem={renderRequest}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No booking requests found</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  filterContainer: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 8,
  },
  filterTabActive: {
    backgroundColor: "#007AFF",
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
  },
  filterTabTextActive: {
    color: "#FFFFFF",
  },
  listContent: {
    padding: 16,
  },
  requestCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  requestHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  guestInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  guestAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#007AFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  guestInitial: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  guestName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  verifiedBadge: {
    fontSize: 12,
    color: "#4CAF50",
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  propertyInfo: {
    marginBottom: 12,
  },
  propertyTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333",
  },
  bookingDetails: {
    backgroundColor: "#F8F8F8",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  detailLabel: {
    fontSize: 14,
    color: "#666",
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
  },
  priceText: {
    color: "#4CAF50",
  },
  messageContainer: {
    backgroundColor: "#F0F7FF",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  messageLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#007AFF",
    marginBottom: 4,
  },
  messageText: {
    fontSize: 14,
    color: "#333",
  },
  requestFooter: {
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
    paddingTop: 8,
  },
  requestTime: {
    fontSize: 12,
    color: "#999",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: "#999",
  },
});
