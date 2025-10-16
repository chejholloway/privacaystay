import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { Booking } from "@vacation-rental/shared-types";
import { ApiClient } from "@vacation-rental/api-client";
import { BookingListCard } from "../../components/booking/BookingListCard";
import { EmptyState } from "../../components/common/EmptyState";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { useAuth } from "../../hooks/useAuth";
import log from "../../utils/logger";

type BookingStatus = "all" | "upcoming" | "current" | "past" | "cancelled";

interface BookingFilter {
  status: BookingStatus;
  label: string;
  icon: string;
}

const BOOKING_FILTERS: BookingFilter[] = [
  { status: "all", label: "All", icon: "list-outline" },
  { status: "upcoming", label: "Upcoming", icon: "calendar-outline" },
  { status: "current", label: "Current", icon: "home-outline" },
  { status: "past", label: "Past", icon: "checkmark-circle-outline" },
  { status: "cancelled", label: "Cancelled", icon: "close-circle-outline" },
];

export const BookingsListScreen: React.FC = () => {
  const navigation = useNavigation();
  const { user } = useAuth();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filteredBookings, setFilteredBookings] = useState<Booking[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<BookingStatus>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize API client
  const apiClient = new ApiClient({
    baseUrl: __DEV__ ? "http://localhost:3000" : "https://your-api-domain.com",
    getAuthToken: async () => {
      // Get token from auth service
      return "your-auth-token";
    },
  });

  const loadBookings = async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const response = await apiClient.getBookings({
        guest_id: user?.id,
        page: 1,
        limit: 50,
      });

      setBookings((response as Booking[]) || []);
    } catch (error) {
      log.error("Failed to load bookings:", error);
      setError(
        error instanceof Error ? error.message : "Failed to load bookings"
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const filterBookings = () => {
    const now = new Date();
    let filtered = bookings;

    switch (selectedFilter) {
      case "upcoming":
        filtered = bookings.filter((booking) => {
          const checkIn = new Date(booking.check_in);
          return checkIn > now && booking.status !== "cancelled";
        });
        break;
      case "current":
        filtered = bookings.filter((booking) => {
          const checkIn = new Date(booking.check_in);
          const checkOut = new Date(booking.check_out);
          return (
            checkIn <= now && checkOut >= now && booking.status === "confirmed"
          );
        });
        break;
      case "past":
        filtered = bookings.filter((booking) => {
          const checkOut = new Date(booking.check_out);
          return checkOut < now && booking.status !== "cancelled";
        });
        break;
      case "cancelled":
        filtered = bookings.filter((booking) => booking.status === "cancelled");
        break;
      default:
        filtered = bookings;
    }

    setFilteredBookings(filtered);
  };

  // Load bookings when screen focuses
  useFocusEffect(
    useCallback(() => {
      loadBookings();
    }, [])
  );

  // Filter bookings when filter changes
  useEffect(() => {
    filterBookings();
  }, [bookings, selectedFilter]);

  const handleBookingPress = (booking: Booking) => {
    (
      navigation as unknown as {
        navigate: (screen: string, params?: unknown) => void;
      }
    ).navigate("BookingDetails", {
      bookingId: booking.id,
    });
  };

  const handleCancelBooking = async (booking: Booking) => {
    Alert.alert(
      "Cancel Booking",
      "Are you sure you want to cancel this booking? This action cannot be undone.",
      [
        { text: "Keep Booking", style: "cancel" },
        {
          text: "Cancel Booking",
          style: "destructive",
          onPress: () => confirmCancelBooking(booking),
        },
      ]
    );
  };

  const confirmCancelBooking = async (booking: Booking) => {
    try {
      await apiClient.cancelBooking(booking.id, "Cancelled by guest");

      // Update local state
      setBookings((prevBookings) =>
        prevBookings.map((b) =>
          b.id === booking.id ? { ...b, status: "cancelled" as const } : b
        )
      );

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

  const handleModifyBooking = (booking: Booking) => {
    (
      navigation as unknown as {
        navigate: (screen: string, params?: unknown) => void;
      }
    ).navigate("BookingModify", {
      bookingId: booking.id,
    });
  };

  const handleContactHost = (booking: Booking) => {
    (
      navigation as unknown as {
        navigate: (screen: string, params?: unknown) => void;
      }
    ).navigate("Messages", {
      conversationId: `booking-${booking.id}`,
      recipientId: booking.property?.host_id,
    });
  };

  const renderBookingCard = ({ item }: { item: Booking }) => (
    <BookingListCard
      booking={item}
      onPress={() => handleBookingPress(item)}
      onCancel={() => handleCancelBooking(item)}
      onModify={() => handleModifyBooking(item)}
      onContactHost={() => handleContactHost(item)}
    />
  );

  const renderFilterButton = (filter: BookingFilter) => {
    const isSelected = selectedFilter === filter.status;
    const count = filteredBookings.length;

    return (
      <TouchableOpacity
        key={filter.status}
        style={[styles.filterButton, isSelected && styles.filterButtonActive]}
        onPress={() => setSelectedFilter(filter.status)}
      >
        <Ionicons
          name={filter.icon as any}
          size={18}
          color={isSelected ? "#007AFF" : "#666"}
        />
        <Text
          style={[
            styles.filterButtonText,
            isSelected && styles.filterButtonTextActive,
          ]}
        >
          {filter.label}
        </Text>
        {isSelected && (
          <View style={styles.filterBadge}>
            <Text style={styles.filterBadgeText}>{count}</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => {
    if (selectedFilter === "all") {
      return (
        <EmptyState
          icon="calendar-outline"
          title="No Bookings Yet"
          message="Start exploring amazing properties and make your first booking!"
          actionText="Browse Properties"
          onAction={() =>
            (
              navigation as unknown as {
                navigate: (screen: string, params?: unknown) => void;
              }
            ).navigate("Search")
          }
        />
      );
    }

    const filterLabel =
      BOOKING_FILTERS.find((f) => f.status === selectedFilter)?.label ||
      "bookings";
    return (
      <EmptyState
        icon="calendar-outline"
        title={`No ${filterLabel} Bookings`}
        message={`You don't have any ${filterLabel.toLowerCase()} bookings at the moment.`}
      />
    );
  };

  const renderError = () => (
    <EmptyState
      icon="alert-circle"
      title="Unable to Load Bookings"
      message={error || "Something went wrong while loading your bookings."}
      actionText="Try Again"
      onAction={() => loadBookings()}
    />
  );

  if (isLoading) {
    return <LoadingSpinner message="Loading your bookings..." />;
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Bookings</Text>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => loadBookings(true)}
        >
          <Ionicons name="refresh-outline" size={24} color="#007AFF" />
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filtersContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={BOOKING_FILTERS}
          renderItem={({ item }) => renderFilterButton(item)}
          keyExtractor={(item) => item.status}
          contentContainerStyle={styles.filtersContent}
        />
      </View>

      {/* Bookings List */}
      {error ? (
        renderError()
      ) : (
        <FlatList
          data={filteredBookings}
          renderItem={renderBookingCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={
            filteredBookings.length === 0
              ? styles.emptyContainer
              : styles.listContent
          }
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => loadBookings(true)}
              tintColor="#007AFF"
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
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
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#333",
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f8f8f8",
    alignItems: "center",
    justifyContent: "center",
  },
  filtersContainer: {
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  filtersContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 12,
    borderRadius: 20,
    backgroundColor: "#f8f8f8",
    borderWidth: 1,
    borderColor: "transparent",
  },
  filterButtonActive: {
    backgroundColor: "#e3f2fd",
    borderColor: "#007AFF",
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#666",
    marginLeft: 6,
  },
  filterButtonTextActive: {
    color: "#007AFF",
  },
  filterBadge: {
    backgroundColor: "#007AFF",
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 6,
    minWidth: 20,
    alignItems: "center",
  },
  filterBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#fff",
  },
  listContent: {
    padding: 16,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 16,
  },
});
