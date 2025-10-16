import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useDebounce } from "../../hooks/useDebounce";
import { useLocation } from "../../hooks/useLocation";
import { SearchFilters } from "../../components/search/SearchFilters";
import { LocationSearch } from "../../components/search/LocationSearch";
import { PropertyCard } from "../../components/property/PropertyCard";
import { EmptyState } from "../../components/common/EmptyState";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { usePropertySearch } from "../../hooks/usePropertySearch";
import { SearchFilters as SearchFiltersType, Property } from "../../types";

const INITIAL_FILTERS: SearchFiltersType = {
  location: "",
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

export const SearchScreen: React.FC = () => {
  const navigation = useNavigation();
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<SearchFiltersType>(INITIAL_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [allProperties, setAllProperties] = useState<Property[]>([]);
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  // Location hook for "Near Me" functionality
  const { location, requestLocation, hasPermission } = useLocation();

  // Debounce search query to avoid excessive API calls
  const debouncedQuery = useDebounce(searchQuery, 500);

  // Update filters when search query changes
  useEffect(() => {
    if (debouncedQuery !== filters.location) {
      setFilters((prev) => ({ ...prev, location: debouncedQuery }));
      setPage(1);
      setAllProperties([]);
    }
  }, [debouncedQuery, filters.location]);

  // Property search hook
  const {
    data: searchData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = usePropertySearch(filters, page, 20);

  // Update properties list when new data arrives
  useEffect(() => {
    if (searchData?.data) {
      if (page === 1) {
        setAllProperties(searchData.data);
      } else {
        setAllProperties((prev) => [...prev, ...searchData.data]);
      }
    }
  }, [searchData, page]);

  const handleSearch = useCallback(() => {
    setPage(1);
    setAllProperties([]);
    refetch();
  }, [refetch]);

  const handleFiltersChange = useCallback((newFilters: SearchFiltersType) => {
    setFilters(newFilters);
    setPage(1);
    setAllProperties([]);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (searchData?.pagination.hasNextPage && !isFetching) {
      setPage((prev) => prev + 1);
    }
  }, [searchData?.pagination.hasNextPage, isFetching]);

  const handleRefresh = useCallback(() => {
    setPage(1);
    setAllProperties([]);
    refetch();
  }, [refetch]);

  const handlePropertyPress = useCallback(
    (property: Property) => {
      (navigation as any).navigate("PropertyDetails", {
        propertyId: property.id,
      });
    },
    [navigation]
  );

  const clearSearch = useCallback(() => {
    setSearchQuery("");
    setFilters(INITIAL_FILTERS);
    setPage(1);
    setAllProperties([]);
    setUserLocation(null);
  }, []);

  const handleLocationSelect = useCallback((locationText: string) => {
    setSearchQuery(locationText);
  }, []);

  const handleLocationCoordinates = useCallback(
    (coordinates: { latitude: number; longitude: number }) => {
      setUserLocation(coordinates);
    },
    []
  );

  const handleNearMePress = useCallback(async () => {
    if (!hasPermission) {
      await requestLocation();
    }

    if (location) {
      const locationText = location.address || location.city || "Near Me";
      setSearchQuery(locationText);
      setUserLocation({
        latitude: location.latitude,
        longitude: location.longitude,
      });
      setFilters((prev) => ({ ...prev, location: locationText }));
    }
  }, [hasPermission, location, requestLocation]);

  const renderProperty = useCallback(
    ({ item }: { item: Property }) => (
      <PropertyCard
        property={item}
        onPress={() => handlePropertyPress(item)}
        style={styles.propertyCard}
      />
    ),
    [handlePropertyPress]
  );

  const renderHeader = () => (
    <View style={styles.header}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBarContainer}>
          <LocationSearch
            value={searchQuery}
            onLocationSelect={handleLocationSelect}
            onLocationCoordinates={handleLocationCoordinates}
            placeholder="Where are you going?"
            showCurrentLocation={true}
          />
        </View>

        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setShowFilters(true)}
        >
          <Ionicons name="options" size={20} color="#007AFF" />
          {Object.keys(filters).some(
            (key) =>
              key !== "location" &&
              key !== "guests" &&
              key !== "adults" &&
              key !== "priceType" &&
              key !== "sortBy" &&
              key !== "viewType" &&
              filters[key as keyof SearchFiltersType] !==
                INITIAL_FILTERS[key as keyof SearchFiltersType]
          ) && <View style={styles.filterIndicator} />}
        </TouchableOpacity>
      </View>

      {/* Quick Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.quickFilters}
        contentContainerStyle={styles.quickFiltersContent}
      >
        {/* Near Me Filter */}
        <TouchableOpacity
          style={[styles.quickFilter, userLocation && styles.quickFilterActive]}
          onPress={handleNearMePress}
        >
          <Ionicons
            name="locate"
            size={16}
            color={userLocation ? "#007AFF" : "#666"}
          />
          <Text
            style={[
              styles.quickFilterText,
              userLocation && styles.quickFilterTextActive,
            ]}
          >
            Near Me
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.quickFilter,
            filters.guests > 1 && styles.quickFilterActive,
          ]}
          onPress={() =>
            handleFiltersChange({
              ...filters,
              guests: filters.guests > 1 ? 1 : 2,
              adults: filters.guests > 1 ? 1 : 2,
            })
          }
        >
          <Ionicons
            name="people"
            size={16}
            color={filters.guests > 1 ? "#007AFF" : "#666"}
          />
          <Text
            style={[
              styles.quickFilterText,
              filters.guests > 1 && styles.quickFilterTextActive,
            ]}
          >
            {filters.guests} Guest{filters.guests > 1 ? "s" : ""}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.quickFilter,
            filters.instantBook && styles.quickFilterActive,
          ]}
          onPress={() =>
            handleFiltersChange({
              ...filters,
              instantBook: !filters.instantBook,
            })
          }
        >
          <Ionicons
            name="flash"
            size={16}
            color={filters.instantBook ? "#007AFF" : "#666"}
          />
          <Text
            style={[
              styles.quickFilterText,
              filters.instantBook && styles.quickFilterTextActive,
            ]}
          >
            Instant Book
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.quickFilter,
            filters.superhost && styles.quickFilterActive,
          ]}
          onPress={() =>
            handleFiltersChange({ ...filters, superhost: !filters.superhost })
          }
        >
          <Ionicons
            name="star"
            size={16}
            color={filters.superhost ? "#007AFF" : "#666"}
          />
          <Text
            style={[
              styles.quickFilterText,
              filters.superhost && styles.quickFilterTextActive,
            ]}
          >
            Superhost
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.quickFilter,
            filters.minPrice || filters.maxPrice
              ? styles.quickFilterActive
              : null,
          ]}
          onPress={() => setShowFilters(true)}
        >
          <Ionicons
            name="pricetag"
            size={16}
            color={filters.minPrice || filters.maxPrice ? "#007AFF" : "#666"}
          />
          <Text
            style={[
              styles.quickFilterText,
              filters.minPrice || filters.maxPrice
                ? styles.quickFilterTextActive
                : null,
            ]}
          >
            Price
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Results Count */}
      {searchData && (
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsCount}>
            {searchData.pagination.totalCount} propert
            {searchData.pagination.totalCount === 1 ? "y" : "ies"} found
          </Text>
          <TouchableOpacity
            style={styles.sortButton}
            onPress={() => setShowFilters(true)}
          >
            <Text style={styles.sortButtonText}>Sort</Text>
            <Ionicons name="chevron-down" size={16} color="#007AFF" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  const renderFooter = () => {
    if (!isFetching || page === 1) return null;

    return (
      <View style={styles.loadingFooter}>
        <ActivityIndicator size="small" color="#007AFF" />
        <Text style={styles.loadingText}>Loading more properties...</Text>
      </View>
    );
  };

  const renderEmptyState = () => {
    if (isLoading && page === 1) {
      return <LoadingSpinner message="Searching properties..." />;
    }

    if (isError) {
      return (
        <EmptyState
          icon="alert-circle"
          title="Search Error"
          message={error?.message || "Something went wrong while searching"}
          actionText="Try Again"
          onAction={handleRefresh}
        />
      );
    }

    if (allProperties.length === 0 && searchQuery) {
      return (
        <EmptyState
          icon="search"
          title="No Properties Found"
          message="Try adjusting your search criteria or filters"
          actionText="Clear Filters"
          onAction={clearSearch}
        />
      );
    }

    if (allProperties.length === 0) {
      return (
        <EmptyState
          icon="home"
          title="Start Your Search"
          message="Enter a destination to find amazing places to stay"
        />
      );
    }

    return null;
  };

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={allProperties}
        renderItem={renderProperty}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmptyState}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={
          allProperties.length === 0
            ? styles.emptyContainer
            : styles.listContent
        }
        refreshControl={
          <RefreshControl
            refreshing={isLoading && page === 1}
            onRefresh={handleRefresh}
            tintColor="#007AFF"
          />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        showsVerticalScrollIndicator={false}
      />

      {/* Search Filters Modal */}
      <SearchFilters
        visible={showFilters}
        filters={filters}
        onFiltersChange={handleFiltersChange}
        onClose={() => setShowFilters(false)}
        onApply={() => {
          setShowFilters(false);
          handleSearch();
        }}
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
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  searchBarContainer: {
    flex: 1,
    marginRight: 12,
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#f8f8f8",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  filterIndicator: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#007AFF",
  },
  quickFilters: {
    marginBottom: 16,
  },
  quickFiltersContent: {
    paddingRight: 16,
  },
  quickFilter: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#f8f8f8",
    marginRight: 8,
  },
  quickFilterActive: {
    backgroundColor: "#e3f2fd",
    borderWidth: 1,
    borderColor: "#007AFF",
  },
  quickFilterText: {
    marginLeft: 4,
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  quickFilterTextActive: {
    color: "#007AFF",
  },
  resultsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  resultsCount: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  sortButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  sortButtonText: {
    fontSize: 14,
    color: "#007AFF",
    marginRight: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  emptyContainer: {
    flexGrow: 1,
  },
  row: {
    justifyContent: "space-between",
  },
  propertyCard: {
    width: "48%",
    marginBottom: 16,
  },
  loadingFooter: {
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
});
