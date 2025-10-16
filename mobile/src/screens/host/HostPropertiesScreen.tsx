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
  Image,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { hostService } from "../../services/hostService";
import { HostProperty } from "../../types/host";

export const HostPropertiesScreen: React.FC = () => {
  const navigation = useNavigation();
  const [properties, setProperties] = useState<HostProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadProperties = async () => {
    try {
      const data = await hostService.getHostProperties();
      setProperties(data);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to load properties:", error);
      Alert.alert("Error", "Failed to load properties");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadProperties();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadProperties();
  };

  const handlePropertyPress = (property: HostProperty) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigation as any).navigate("PropertyEdit", { propertyId: property.id });
  };

  const handleToggleStatus = async (property: HostProperty) => {
    const newStatus = property.status === "active" ? "inactive" : "active";
    const action = newStatus === "active" ? "activate" : "deactivate";

    Alert.alert(
      `${action.charAt(0).toUpperCase() + action.slice(1)} Property`,
      `Are you sure you want to ${action} "${property.title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: action.charAt(0).toUpperCase() + action.slice(1),
          onPress: async () => {
            try {
              await hostService.updatePropertyStatus(property.id, newStatus);
              loadProperties();
            } catch (error) {
              // eslint-disable-next-line no-console
              console.error("Failed to update property status:", error);
              Alert.alert("Error", "Failed to update property status");
            }
          },
        },
      ]
    );
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const renderProperty = ({ item }: { item: HostProperty }) => (
    <TouchableOpacity
      style={styles.propertyCard}
      onPress={() => handlePropertyPress(item)}
    >
      {/* Property Image */}
      <View style={styles.imageContainer}>
        {item.images && item.images.length > 0 ? (
          <Image
            source={{ uri: item.images[0] }}
            style={styles.propertyImage}
            resizeMode="cover"
            alt={`${item.title} property image`}
          />
        ) : (
          <View style={[styles.propertyImage, styles.placeholderImage]}>
            <Text style={styles.placeholderText}>No Image</Text>
          </View>
        )}
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor:
                item.status === "active"
                  ? "#4CAF50"
                  : item.status === "inactive"
                    ? "#FF9800"
                    : "#9E9E9E",
            },
          ]}
        >
          <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
        </View>
      </View>

      {/* Property Details */}
      <View style={styles.propertyDetails}>
        <Text style={styles.propertyTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.propertyLocation}>
          {item.city}, {item.state}
        </Text>

        <View style={styles.propertyStats}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>🛏️ {item.bedrooms} beds</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>🚿 {item.bathrooms} baths</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>👥 {item.max_guests} guests</Text>
          </View>
        </View>

        <View style={styles.propertyFooter}>
          <View>
            <Text style={styles.priceLabel}>Price per night</Text>
            <Text style={styles.priceValue}>
              {formatCurrency(item.price_per_night)}
            </Text>
          </View>
          <View style={styles.ratingContainer}>
            {item.average_rating ? (
              <>
                <Text style={styles.ratingValue}>
                  ⭐ {item.average_rating.toFixed(1)}
                </Text>
                <Text style={styles.reviewCount}>
                  ({item.review_count} reviews)
                </Text>
              </>
            ) : (
              <Text style={styles.noReviews}>No reviews yet</Text>
            )}
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.editButton]}
            onPress={() => handlePropertyPress(item)}
          >
            <Text style={styles.actionButtonText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.actionButton,
              item.status === "active"
                ? styles.deactivateButton
                : styles.activateButton,
            ]}
            onPress={() => handleToggleStatus(item)}
          >
            <Text style={styles.actionButtonText}>
              {item.status === "active" ? "Deactivate" : "Activate"}
            </Text>
          </TouchableOpacity>
        </View>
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
      <FlatList
        data={properties}
        renderItem={renderProperty}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No properties found</Text>
            <TouchableOpacity
              style={styles.addButton}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              onPress={() => (navigation as any).navigate("PropertyCreate")}
            >
              <Text style={styles.addButtonText}>Add Your First Property</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Floating Add Button */}
      {properties.length > 0 && (
        <TouchableOpacity
          style={styles.floatingButton}
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          onPress={() => (navigation as any).navigate("PropertyCreate")}
        >
          <Text style={styles.floatingButtonText}>+</Text>
        </TouchableOpacity>
      )}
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
  listContent: {
    padding: 16,
  },
  propertyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: "hidden",
  },
  imageContainer: {
    position: "relative",
  },
  propertyImage: {
    width: "100%",
    height: 200,
  },
  placeholderImage: {
    backgroundColor: "#E0E0E0",
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    fontSize: 16,
    color: "#999",
  },
  statusBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  propertyDetails: {
    padding: 16,
  },
  propertyTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  propertyLocation: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
  },
  propertyStats: {
    flexDirection: "row",
    marginBottom: 12,
  },
  statItem: {
    marginRight: 16,
  },
  statLabel: {
    fontSize: 13,
    color: "#666",
  },
  propertyFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
    marginBottom: 12,
  },
  priceLabel: {
    fontSize: 12,
    color: "#666",
  },
  priceValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#4CAF50",
  },
  ratingContainer: {
    alignItems: "flex-end",
  },
  ratingValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
  },
  reviewCount: {
    fontSize: 12,
    color: "#666",
  },
  noReviews: {
    fontSize: 12,
    color: "#999",
  },
  actionButtons: {
    flexDirection: "row",
    gap: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  editButton: {
    backgroundColor: "#007AFF",
  },
  activateButton: {
    backgroundColor: "#4CAF50",
  },
  deactivateButton: {
    backgroundColor: "#FF9800",
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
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
    marginBottom: 20,
  },
  addButton: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  floatingButton: {
    position: "absolute",
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#007AFF",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  floatingButtonText: {
    fontSize: 32,
    color: "#FFFFFF",
    fontWeight: "300",
  },
});
