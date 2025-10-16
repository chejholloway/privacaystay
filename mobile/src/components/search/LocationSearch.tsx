import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocation } from "../../hooks/useLocation";
import { useDebounce } from "../../hooks/useDebounce";
import { LocationService, LocationInfo } from "../../services/locationService";

interface LocationSearchProps {
  value: string;
  onLocationSelect: (location: string) => void;
  onLocationCoordinates?: (coordinates: {
    latitude: number;
    longitude: number;
  }) => void;
  placeholder?: string;
  showCurrentLocation?: boolean;
}

interface LocationSuggestion {
  id: string;
  title: string;
  subtitle?: string;
  coordinates?: { latitude: number; longitude: number };
  isCurrentLocation?: boolean;
}

export const LocationSearch: React.FC<LocationSearchProps> = ({
  value,
  onLocationSelect,
  onLocationCoordinates,
  placeholder = "Where are you going?",
  showCurrentLocation = true,
}) => {
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [inputValue, setInputValue] = useState(value);

  const { location, isLoading, requestLocation, hasPermission } = useLocation();
  const debouncedQuery = useDebounce(inputValue, 500);

  // const locationService = LocationService.getInstance();

  // Search for locations when query changes
  useEffect(() => {
    const searchLocations = async () => {
      if (!debouncedQuery || debouncedQuery.length < 2) {
        setSuggestions([]);
        return;
      }

      setIsSearching(true);

      try {
        // Mock location suggestions - in a real app, this would use a geocoding service
        const mockSuggestions: LocationSuggestion[] = [
          {
            id: "1",
            title: `${debouncedQuery}, California, USA`,
            subtitle: "City in California",
            coordinates: { latitude: 37.7749, longitude: -122.4194 },
          },
          {
            id: "2",
            title: `${debouncedQuery}, New York, USA`,
            subtitle: "City in New York",
            coordinates: { latitude: 40.7128, longitude: -74.006 },
          },
          {
            id: "3",
            title: `${debouncedQuery}, Florida, USA`,
            subtitle: "City in Florida",
            coordinates: { latitude: 25.7617, longitude: -80.1918 },
          },
          {
            id: "4",
            title: `${debouncedQuery}, Texas, USA`,
            subtitle: "City in Texas",
            coordinates: { latitude: 29.7604, longitude: -95.3698 },
          },
        ];

        // Filter suggestions based on query
        const filteredSuggestions = mockSuggestions.filter((suggestion) =>
          suggestion.title.toLowerCase().includes(debouncedQuery.toLowerCase())
        );

        setSuggestions(filteredSuggestions);
      } catch (error) {
        // Error searching locations
        setSuggestions([]);
      } finally {
        setIsSearching(false);
      }
    };

    searchLocations();
  }, [debouncedQuery]);

  // Add current location to suggestions if available
  useEffect(() => {
    if (showCurrentLocation && location && debouncedQuery.length >= 2) {
      const currentLocationSuggestion: LocationSuggestion = {
        id: "current",
        title: "Current Location",
        subtitle:
          location.address ||
          `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`,
        coordinates: {
          latitude: location.latitude,
          longitude: location.longitude,
        },
        isCurrentLocation: true,
      };

      setSuggestions((prev) => [currentLocationSuggestion, ...prev]);
    }
  }, [location, debouncedQuery, showCurrentLocation]);

  const handleInputChange = (text: string) => {
    setInputValue(text);
    setShowSuggestions(text.length > 0);
  };

  const handleLocationSelect = (suggestion: LocationSuggestion) => {
    setInputValue(suggestion.title);
    setShowSuggestions(false);
    onLocationSelect(suggestion.title);

    if (suggestion.coordinates && onLocationCoordinates) {
      onLocationCoordinates(suggestion.coordinates);
    }
  };

  const handleCurrentLocationPress = async () => {
    if (!hasPermission) {
      await requestLocation();
    } else if (location) {
      const locationText =
        location.address || `${location.city || "Current Location"}`;
      setInputValue(locationText);
      onLocationSelect(locationText);

      if (onLocationCoordinates) {
        onLocationCoordinates({
          latitude: location.latitude,
          longitude: location.longitude,
        });
      }
    } else {
      await requestLocation();
    }
  };

  const handleClearInput = () => {
    setInputValue("");
    setShowSuggestions(false);
    onLocationSelect("");
  };

  const renderSuggestion = ({ item }: { item: LocationSuggestion }) => (
    <TouchableOpacity
      style={styles.suggestionItem}
      onPress={() => handleLocationSelect(item)}
    >
      <View style={styles.suggestionIcon}>
        <Ionicons
          name={item.isCurrentLocation ? "location" : "location-outline"}
          size={20}
          color={item.isCurrentLocation ? "#007AFF" : "#666"}
        />
      </View>
      <View style={styles.suggestionContent}>
        <Text
          style={[
            styles.suggestionTitle,
            item.isCurrentLocation && styles.currentLocationTitle,
          ]}
        >
          {item.title}
        </Text>
        {item.subtitle && (
          <Text style={styles.suggestionSubtitle}>{item.subtitle}</Text>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.inputContainer}>
        <Ionicons
          name="search"
          size={20}
          color="#666"
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.input}
          value={inputValue}
          onChangeText={handleInputChange}
          placeholder={placeholder}
          placeholderTextColor="#999"
          onFocus={() => setShowSuggestions(inputValue.length > 0)}
          autoCapitalize="words"
          autoCorrect={false}
        />

        {showCurrentLocation && (
          <TouchableOpacity
            style={styles.currentLocationButton}
            onPress={handleCurrentLocationPress}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#007AFF" />
            ) : (
              <Ionicons name="locate" size={20} color="#007AFF" />
            )}
          </TouchableOpacity>
        )}

        {inputValue.length > 0 && (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={handleClearInput}
          >
            <Ionicons name="close-circle" size={20} color="#666" />
          </TouchableOpacity>
        )}
      </View>

      {showSuggestions && (
        <View style={styles.suggestionsContainer}>
          {isSearching ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="#007AFF" />
              <Text style={styles.loadingText}>Searching locations...</Text>
            </View>
          ) : suggestions.length > 0 ? (
            <FlatList
              data={suggestions}
              renderItem={renderSuggestion}
              keyExtractor={(item) => item.id}
              style={styles.suggestionsList}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            />
          ) : debouncedQuery.length >= 2 ? (
            <View style={styles.noResultsContainer}>
              <Text style={styles.noResultsText}>No locations found</Text>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "relative",
    zIndex: 1000,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8f8f8",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: "#333",
  },
  currentLocationButton: {
    padding: 4,
    marginLeft: 8,
  },
  clearButton: {
    padding: 4,
    marginLeft: 8,
  },
  suggestionsContainer: {
    position: "absolute",
    top: 52,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    maxHeight: 200,
    zIndex: 1001,
  },
  suggestionsList: {
    maxHeight: 200,
  },
  suggestionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  suggestionIcon: {
    marginRight: 12,
  },
  suggestionContent: {
    flex: 1,
  },
  suggestionTitle: {
    fontSize: 16,
    color: "#333",
    fontWeight: "500",
  },
  currentLocationTitle: {
    color: "#007AFF",
  },
  suggestionSubtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
  },
  loadingText: {
    marginLeft: 8,
    fontSize: 14,
    color: "#666",
  },
  noResultsContainer: {
    alignItems: "center",
    paddingVertical: 20,
  },
  noResultsText: {
    fontSize: 14,
    color: "#666",
  },
});
