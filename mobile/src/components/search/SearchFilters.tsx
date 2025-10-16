import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { SearchFilters as SearchFiltersType } from "../../types";

interface SearchFiltersProps {
  visible: boolean;
  filters: SearchFiltersType;
  onFiltersChange: (filters: SearchFiltersType) => void;
  onClose: () => void;
  onApply: () => void;
}

const PROPERTY_TYPES = [
  { value: "apartment", label: "Apartment", icon: "business" },
  { value: "house", label: "House", icon: "home" },
  { value: "condo", label: "Condo", icon: "business" },
  { value: "villa", label: "Villa", icon: "home" },
  { value: "cabin", label: "Cabin", icon: "log-cabin" },
  { value: "studio", label: "Studio", icon: "bed" },
];

const AMENITIES = [
  { id: "wifi", label: "WiFi", icon: "wifi" },
  { id: "kitchen", label: "Kitchen", icon: "restaurant" },
  { id: "parking", label: "Parking", icon: "car" },
  { id: "pool", label: "Pool", icon: "water" },
  { id: "gym", label: "Gym", icon: "fitness" },
  { id: "pet_friendly", label: "Pet Friendly", icon: "paw" },
  { id: "air_conditioning", label: "AC", icon: "snow" },
  { id: "heating", label: "Heating", icon: "flame" },
];

const SORT_OPTIONS = [
  { value: "relevance", label: "Best Match" },
  { value: "price_low", label: "Price: Low to High" },
  { value: "price_high", label: "Price: High to Low" },
  { value: "rating", label: "Highest Rated" },
  { value: "distance", label: "Distance" },
  { value: "newest", label: "Newest" },
];

export const SearchFilters: React.FC<SearchFiltersProps> = ({
  visible,
  filters,
  onFiltersChange,
  onClose,
  onApply,
}) => {
  const [localFilters, setLocalFilters] = useState<SearchFiltersType>(filters);
  const [activeTab, setActiveTab] = useState<
    "basics" | "property" | "amenities" | "more"
  >("basics");

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const handleLocalFilterChange = (
    key: keyof SearchFiltersType,
    value: string | number | boolean | string[]
  ) => {
    setLocalFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleGuestChange = (
    type: "adults" | "children" | "infants" | "pets",
    increment: boolean
  ) => {
    const currentValue = localFilters[type] || 0;
    const newValue = increment
      ? currentValue + 1
      : Math.max(0, currentValue - 1);

    // Ensure at least 1 adult
    if (type === "adults" && newValue < 1) return;

    const newFilters = { ...localFilters, [type]: newValue };
    newFilters.guests = (newFilters.adults || 1) + (newFilters.children || 0);

    setLocalFilters(newFilters);
  };

  const handlePropertyTypeToggle = (type: string) => {
    const currentTypes = localFilters.propertyTypes || [];
    const newTypes = currentTypes.includes(type)
      ? currentTypes.filter((t) => t !== type)
      : [...currentTypes, type];

    handleLocalFilterChange("propertyTypes", newTypes);
  };

  const handleAmenityToggle = (amenityId: string) => {
    const currentAmenities = localFilters.essentials || [];
    const newAmenities = currentAmenities.includes(amenityId)
      ? currentAmenities.filter((a) => a !== amenityId)
      : [...currentAmenities, amenityId];

    handleLocalFilterChange("essentials", newAmenities);
  };

  const handleApply = () => {
    onFiltersChange(localFilters);
    onApply();
  };

  const handleReset = () => {
    const resetFilters: SearchFiltersType = {
      location: localFilters.location,
      guests: 1,
      adults: 1,
      children: 0,
      infants: 0,
      pets: 0,
      priceType: "per_night",
      sortBy: "relevance",
      viewType: "grid",
      flexibleDates: false,
      instantBook: false,
      superhost: false,
    };
    setLocalFilters(resetFilters);
  };

  const renderTabButton = (
    tab: typeof activeTab,
    label: string,
    icon: string
  ) => (
    <TouchableOpacity
      style={[styles.tabButton, activeTab === tab && styles.tabButtonActive]}
      onPress={() => setActiveTab(tab)}
    >
      <Ionicons
        name={icon as keyof typeof Ionicons.glyphMap}
        size={20}
        color={activeTab === tab ? "#007AFF" : "#666"}
      />
      <Text
        style={[
          styles.tabButtonText,
          activeTab === tab && styles.tabButtonTextActive,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderBasicsTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Guests */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Guests</Text>

        <View style={styles.guestRow}>
          <View style={styles.guestInfo}>
            <Text style={styles.guestLabel}>Adults</Text>
            <Text style={styles.guestSubLabel}>Ages 13 or above</Text>
          </View>
          <View style={styles.guestControls}>
            <TouchableOpacity
              style={[
                styles.guestButton,
                (localFilters.adults || 1) <= 1 && styles.guestButtonDisabled,
              ]}
              onPress={() => handleGuestChange("adults", false)}
              disabled={(localFilters.adults || 1) <= 1}
            >
              <Ionicons
                name="remove"
                size={20}
                color={(localFilters.adults || 1) <= 1 ? "#ccc" : "#007AFF"}
              />
            </TouchableOpacity>
            <Text style={styles.guestCount}>{localFilters.adults || 1}</Text>
            <TouchableOpacity
              style={styles.guestButton}
              onPress={() => handleGuestChange("adults", true)}
            >
              <Ionicons name="add" size={20} color="#007AFF" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.guestRow}>
          <View style={styles.guestInfo}>
            <Text style={styles.guestLabel}>Children</Text>
            <Text style={styles.guestSubLabel}>Ages 2-12</Text>
          </View>
          <View style={styles.guestControls}>
            <TouchableOpacity
              style={[
                styles.guestButton,
                (localFilters.children || 0) <= 0 && styles.guestButtonDisabled,
              ]}
              onPress={() => handleGuestChange("children", false)}
              disabled={(localFilters.children || 0) <= 0}
            >
              <Ionicons
                name="remove"
                size={20}
                color={(localFilters.children || 0) <= 0 ? "#ccc" : "#007AFF"}
              />
            </TouchableOpacity>
            <Text style={styles.guestCount}>{localFilters.children || 0}</Text>
            <TouchableOpacity
              style={styles.guestButton}
              onPress={() => handleGuestChange("children", true)}
            >
              <Ionicons name="add" size={20} color="#007AFF" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.guestRow}>
          <View style={styles.guestInfo}>
            <Text style={styles.guestLabel}>Infants</Text>
            <Text style={styles.guestSubLabel}>Under 2</Text>
          </View>
          <View style={styles.guestControls}>
            <TouchableOpacity
              style={[
                styles.guestButton,
                (localFilters.infants || 0) <= 0 && styles.guestButtonDisabled,
              ]}
              onPress={() => handleGuestChange("infants", false)}
              disabled={(localFilters.infants || 0) <= 0}
            >
              <Ionicons
                name="remove"
                size={20}
                color={(localFilters.infants || 0) <= 0 ? "#ccc" : "#007AFF"}
              />
            </TouchableOpacity>
            <Text style={styles.guestCount}>{localFilters.infants || 0}</Text>
            <TouchableOpacity
              style={styles.guestButton}
              onPress={() => handleGuestChange("infants", true)}
            >
              <Ionicons name="add" size={20} color="#007AFF" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.guestRow}>
          <View style={styles.guestInfo}>
            <Text style={styles.guestLabel}>Pets</Text>
            <Text style={styles.guestSubLabel}>Bringing a service animal?</Text>
          </View>
          <View style={styles.guestControls}>
            <TouchableOpacity
              style={[
                styles.guestButton,
                (localFilters.pets || 0) <= 0 && styles.guestButtonDisabled,
              ]}
              onPress={() => handleGuestChange("pets", false)}
              disabled={(localFilters.pets || 0) <= 0}
            >
              <Ionicons
                name="remove"
                size={20}
                color={(localFilters.pets || 0) <= 0 ? "#ccc" : "#007AFF"}
              />
            </TouchableOpacity>
            <Text style={styles.guestCount}>{localFilters.pets || 0}</Text>
            <TouchableOpacity
              style={styles.guestButton}
              onPress={() => handleGuestChange("pets", true)}
            >
              <Ionicons name="add" size={20} color="#007AFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Price Range */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Price Range</Text>
        <View style={styles.priceContainer}>
          <Text style={styles.priceLabel}>
            ${localFilters.minPrice || 0} - ${localFilters.maxPrice || 1000}+
            per night
          </Text>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={1000}
            value={localFilters.minPrice || 0}
            onValueChange={(value) =>
              handleLocalFilterChange("minPrice", Math.round(value))
            }
            minimumTrackTintColor="#007AFF"
            maximumTrackTintColor="#e0e0e0"
            thumbStyle={styles.sliderThumb}
          />
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={1000}
            value={localFilters.maxPrice || 1000}
            onValueChange={(value) =>
              handleLocalFilterChange("maxPrice", Math.round(value))
            }
            minimumTrackTintColor="#007AFF"
            maximumTrackTintColor="#e0e0e0"
            thumbStyle={styles.sliderThumb}
          />
        </View>
      </View>

      {/* Rooms */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Rooms</Text>
        <View style={styles.roomsContainer}>
          <View style={styles.roomRow}>
            <Text style={styles.roomLabel}>Bedrooms</Text>
            <View style={styles.roomButtons}>
              {[0, 1, 2, 3, 4, 5].map((num) => (
                <TouchableOpacity
                  key={num}
                  style={[
                    styles.roomButton,
                    localFilters.bedrooms === num && styles.roomButtonActive,
                  ]}
                  onPress={() =>
                    handleLocalFilterChange(
                      "bedrooms",
                      localFilters.bedrooms === num ? undefined : num
                    )
                  }
                >
                  <Text
                    style={[
                      styles.roomButtonText,
                      localFilters.bedrooms === num &&
                        styles.roomButtonTextActive,
                    ]}
                  >
                    {num === 0 ? "Any" : num === 5 ? "5+" : num.toString()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.roomRow}>
            <Text style={styles.roomLabel}>Bathrooms</Text>
            <View style={styles.roomButtons}>
              {[0, 1, 2, 3, 4, 5].map((num) => (
                <TouchableOpacity
                  key={num}
                  style={[
                    styles.roomButton,
                    localFilters.bathrooms === num && styles.roomButtonActive,
                  ]}
                  onPress={() =>
                    handleLocalFilterChange(
                      "bathrooms",
                      localFilters.bathrooms === num ? undefined : num
                    )
                  }
                >
                  <Text
                    style={[
                      styles.roomButtonText,
                      localFilters.bathrooms === num &&
                        styles.roomButtonTextActive,
                    ]}
                  >
                    {num === 0 ? "Any" : num === 5 ? "5+" : num.toString()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const renderPropertyTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Property Type</Text>
        <View style={styles.propertyTypesGrid}>
          {PROPERTY_TYPES.map((type) => (
            <TouchableOpacity
              key={type.value}
              style={[
                styles.propertyTypeButton,
                (localFilters.propertyTypes || []).includes(type.value) &&
                  styles.propertyTypeButtonActive,
              ]}
              onPress={() => handlePropertyTypeToggle(type.value)}
            >
              <Ionicons
                name={type.icon as keyof typeof Ionicons.glyphMap}
                size={24}
                color={
                  (localFilters.propertyTypes || []).includes(type.value)
                    ? "#007AFF"
                    : "#666"
                }
              />
              <Text
                style={[
                  styles.propertyTypeText,
                  (localFilters.propertyTypes || []).includes(type.value) &&
                    styles.propertyTypeTextActive,
                ]}
              >
                {type.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );

  const renderAmenitiesTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Amenities</Text>
        <View style={styles.amenitiesGrid}>
          {AMENITIES.map((amenity) => (
            <TouchableOpacity
              key={amenity.id}
              style={[
                styles.amenityButton,
                (localFilters.essentials || []).includes(amenity.id) &&
                  styles.amenityButtonActive,
              ]}
              onPress={() => handleAmenityToggle(amenity.id)}
            >
              <Ionicons
                name={amenity.icon as keyof typeof Ionicons.glyphMap}
                size={20}
                color={
                  (localFilters.essentials || []).includes(amenity.id)
                    ? "#007AFF"
                    : "#666"
                }
              />
              <Text
                style={[
                  styles.amenityText,
                  (localFilters.essentials || []).includes(amenity.id) &&
                    styles.amenityTextActive,
                ]}
              >
                {amenity.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );

  const renderMoreTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Booking Options</Text>

        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={styles.switchLabel}>Instant Book</Text>
            <Text style={styles.switchSubLabel}>
              Book without waiting for host approval
            </Text>
          </View>
          <Switch
            value={localFilters.instantBook || false}
            onValueChange={(value) =>
              handleLocalFilterChange("instantBook", value)
            }
            trackColor={{ false: "#e0e0e0", true: "#007AFF" }}
            thumbColor="#fff"
          />
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={styles.switchLabel}>Superhost</Text>
            <Text style={styles.switchSubLabel}>
              Stay with recognized hosts
            </Text>
          </View>
          <Switch
            value={localFilters.superhost || false}
            onValueChange={(value) =>
              handleLocalFilterChange("superhost", value)
            }
            trackColor={{ false: "#e0e0e0", true: "#007AFF" }}
            thumbColor="#fff"
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Sort By</Text>
        {SORT_OPTIONS.map((option) => (
          <TouchableOpacity
            key={option.value}
            style={[
              styles.sortOption,
              localFilters.sortBy === option.value && styles.sortOptionActive,
            ]}
            onPress={() => handleLocalFilterChange("sortBy", option.value)}
          >
            <Text
              style={[
                styles.sortOptionText,
                localFilters.sortBy === option.value &&
                  styles.sortOptionTextActive,
              ]}
            >
              {option.label}
            </Text>
            {localFilters.sortBy === option.value && (
              <Ionicons name="checkmark" size={20} color="#007AFF" />
            )}
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Filters</Text>
          <TouchableOpacity onPress={handleReset} style={styles.resetButton}>
            <Text style={styles.resetButtonText}>Reset</Text>
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          {renderTabButton("basics", "Basics", "options")}
          {renderTabButton("property", "Property", "home")}
          {renderTabButton("amenities", "Amenities", "checkmark-circle")}
          {renderTabButton("more", "More", "ellipsis-horizontal")}
        </View>

        {/* Tab Content */}
        <View style={styles.content}>
          {activeTab === "basics" && renderBasicsTab()}
          {activeTab === "property" && renderPropertyTab()}
          {activeTab === "amenities" && renderAmenitiesTab()}
          {activeTab === "more" && renderMoreTab()}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <TouchableOpacity style={styles.applyButton} onPress={handleApply}>
            <Text style={styles.applyButtonText}>Apply Filters</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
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
  closeButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  resetButton: {
    padding: 8,
  },
  resetButtonText: {
    fontSize: 16,
    color: "#007AFF",
  },
  tabs: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  tabButtonActive: {
    borderBottomWidth: 2,
    borderBottomColor: "#007AFF",
  },
  tabButtonText: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
    textAlign: "center",
  },
  tabButtonTextActive: {
    color: "#007AFF",
    fontWeight: "600",
  },
  content: {
    flex: 1,
  },
  tabContent: {
    flex: 1,
    paddingHorizontal: 16,
  },
  section: {
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 16,
  },
  guestRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
  },
  guestInfo: {
    flex: 1,
  },
  guestLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: "#333",
  },
  guestSubLabel: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  guestControls: {
    flexDirection: "row",
    alignItems: "center",
  },
  guestButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#007AFF",
    alignItems: "center",
    justifyContent: "center",
  },
  guestButtonDisabled: {
    borderColor: "#ccc",
  },
  guestCount: {
    fontSize: 16,
    fontWeight: "500",
    color: "#333",
    marginHorizontal: 16,
    minWidth: 20,
    textAlign: "center",
  },
  priceContainer: {
    paddingVertical: 8,
  },
  priceLabel: {
    fontSize: 16,
    color: "#333",
    textAlign: "center",
    marginBottom: 16,
  },
  slider: {
    width: "100%",
    height: 40,
    marginVertical: 8,
  },
  sliderThumb: {
    backgroundColor: "#007AFF",
    width: 20,
    height: 20,
  },
  roomsContainer: {
    gap: 16,
  },
  roomRow: {
    gap: 12,
  },
  roomLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: "#333",
  },
  roomButtons: {
    flexDirection: "row",
    gap: 8,
  },
  roomButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    backgroundColor: "#f8f8f8",
  },
  roomButtonActive: {
    borderColor: "#007AFF",
    backgroundColor: "#e3f2fd",
  },
  roomButtonText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  roomButtonTextActive: {
    color: "#007AFF",
  },
  propertyTypesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  propertyTypeButton: {
    width: "30%",
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    backgroundColor: "#f8f8f8",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  propertyTypeButtonActive: {
    borderColor: "#007AFF",
    backgroundColor: "#e3f2fd",
  },
  propertyTypeText: {
    fontSize: 12,
    color: "#666",
    fontWeight: "500",
    textAlign: "center",
  },
  propertyTypeTextActive: {
    color: "#007AFF",
  },
  amenitiesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  amenityButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    backgroundColor: "#f8f8f8",
    gap: 8,
  },
  amenityButtonActive: {
    borderColor: "#007AFF",
    backgroundColor: "#e3f2fd",
  },
  amenityText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  amenityTextActive: {
    color: "#007AFF",
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
  },
  switchInfo: {
    flex: 1,
  },
  switchLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: "#333",
  },
  switchSubLabel: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  sortOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: -16,
  },
  sortOptionActive: {
    backgroundColor: "#f0f8ff",
  },
  sortOptionText: {
    fontSize: 16,
    color: "#333",
  },
  sortOptionTextActive: {
    color: "#007AFF",
    fontWeight: "500",
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  applyButton: {
    backgroundColor: "#007AFF",
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
});
