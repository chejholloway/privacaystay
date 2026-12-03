"use client";

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useEffect,
} from "react";
import { useAuth } from "@/contexts/auth-context";
import { supabase } from "@/lib/supabase";
import {
  SearchFilters,
  SearchState,
  SavedSearch,
  MapBounds,
  DEFAULT_SEARCH_FILTERS,
} from "@/types/search";
import { Property } from "@/types";
import { debounce, createCacheKey, generateSearchId } from "@/lib/search-utils";
import { validateSearchFilters } from "@/lib/search-validation";

// Action Types
type SearchAction =
  | { type: "SET_FILTERS"; payload: Partial<SearchFilters> }
  | { type: "RESET_FILTERS" }
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "SET_ERROR"; payload: string | null }
  | {
      type: "SET_RESULTS";
      payload: { properties: Property[]; totalCount: number; hasMore: boolean };
    }
  | {
      type: "APPEND_RESULTS";
      payload: { properties: Property[]; hasMore: boolean };
    }
  | { type: "SET_MAP_BOUNDS"; payload: MapBounds | null }
  | { type: "SET_SAVED_SEARCHES"; payload: SavedSearch[] }
  | { type: "ADD_SAVED_SEARCH"; payload: SavedSearch }
  | { type: "REMOVE_SAVED_SEARCH"; payload: string }
  | { type: "SET_FAVORITES"; payload: string[] }
  | { type: "TOGGLE_FAVORITE"; payload: string }
  | { type: "ADD_TO_HISTORY"; payload: SearchFilters }
  | { type: "SET_RECOMMENDATIONS"; payload: Property[] }
  | { type: "CLEAR_RESULTS" };

// Context Type
interface SearchContextType {
  // State
  state: SearchState;

  // Filter Actions
  updateFilters: (filters: Partial<SearchFilters>) => void;
  resetFilters: () => void;

  // Search Actions
  search: (filters?: Partial<SearchFilters>) => Promise<void>;
  loadMore: () => Promise<void>;
  clearResults: () => void;

  // Map Actions
  updateMapBounds: (bounds: MapBounds | null) => void;
  searchInBounds: (bounds: MapBounds) => Promise<void>;

  // Saved Searches
  saveSearch: (name: string, filters?: SearchFilters) => Promise<void>;
  deleteSavedSearch: (id: string) => Promise<void>;
  applySavedSearch: (savedSearch: SavedSearch) => void;

  // Favorites
  toggleFavorite: (propertyId: string) => Promise<void>;

  // Recommendations
  loadRecommendations: () => Promise<void>;

  // Utilities
  isLoading: boolean;
  hasError: boolean;
  canLoadMore: boolean;

  // TanStack Query integration
  invalidateQueryCache: () => void;
  syncWithQueryCache: (queryResults: Property[], totalCount: number) => void;
}

// Initial State
const initialState: SearchState = {
  filters: DEFAULT_SEARCH_FILTERS,
  results: [],
  loading: false,
  error: null,
  mapBounds: null,
  savedSearches: [],
  favorites: [],
  searchHistory: [],
  recommendations: [],
};

// Reducer
function searchReducer(state: SearchState, action: SearchAction): SearchState {
  switch (action.type) {
    case "SET_FILTERS":
      return {
        ...state,
        filters: { ...state.filters, ...action.payload },
        error: null,
      };

    case "RESET_FILTERS":
      return {
        ...state,
        filters: DEFAULT_SEARCH_FILTERS,
        results: [],
        error: null,
      };

    case "SET_LOADING":
      return {
        ...state,
        loading: action.payload,
      };

    case "SET_ERROR":
      return {
        ...state,
        error: action.payload,
        loading: false,
      };

    case "SET_RESULTS":
      return {
        ...state,
        results: action.payload.properties,
        loading: false,
        error: null,
      };

    case "APPEND_RESULTS":
      return {
        ...state,
        results: [...state.results, ...action.payload.properties],
        loading: false,
      };

    case "CLEAR_RESULTS":
      return {
        ...state,
        results: [],
        error: null,
      };

    case "SET_MAP_BOUNDS":
      return {
        ...state,
        mapBounds: action.payload,
      };

    case "SET_SAVED_SEARCHES":
      return {
        ...state,
        savedSearches: action.payload,
      };

    case "ADD_SAVED_SEARCH":
      return {
        ...state,
        savedSearches: [action.payload, ...state.savedSearches],
      };

    case "REMOVE_SAVED_SEARCH":
      return {
        ...state,
        savedSearches: state.savedSearches.filter(
          (s) => s.id !== action.payload
        ),
      };

    case "SET_FAVORITES":
      return {
        ...state,
        favorites: action.payload,
      };

    case "TOGGLE_FAVORITE":
      const isFavorite = state.favorites.includes(action.payload);
      return {
        ...state,
        favorites: isFavorite
          ? state.favorites.filter((id) => id !== action.payload)
          : [...state.favorites, action.payload],
      };

    case "ADD_TO_HISTORY":
      const newHistory = [action.payload, ...state.searchHistory.slice(0, 9)]; // Keep last 10
      return {
        ...state,
        searchHistory: newHistory,
      };

    case "SET_RECOMMENDATIONS":
      return {
        ...state,
        recommendations: action.payload,
      };

    default:
      return state;
  }
}

// Create Context
const SearchContext = createContext<SearchContextType | null>(null);

// Cache for search results
const searchCache = new Map<
  string,
  { data: Property[]; timestamp: number; totalCount: number }
>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Provider Component
export function SearchProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(searchReducer, initialState);
  const { user } = useAuth();

  // Load initial data
  useEffect(() => {
    if (user) {
      loadSavedSearches();
      loadFavorites();
      loadRecommendations();
    }
  }, [user]);

  // Debounced search function
  const debouncedSearch = useCallback(
    debounce(async (filters: SearchFilters) => {
      await performSearch(filters);
    }, 300),
    []
  );

  // Update filters
  const updateFilters = useCallback(
    (newFilters: Partial<SearchFilters>) => {
      dispatch({ type: "SET_FILTERS", payload: newFilters });

      // Auto-search if we have location or other key filters
      const updatedFilters = { ...state.filters, ...newFilters };
      if (
        updatedFilters.location ||
        updatedFilters.checkIn ||
        updatedFilters.bounds
      ) {
        debouncedSearch(updatedFilters);
      }
    },
    [state.filters, debouncedSearch]
  );

  // Reset filters
  const resetFilters = useCallback(() => {
    dispatch({ type: "RESET_FILTERS" });
  }, []);

  // Perform search
  const performSearch = async (
    filters: SearchFilters,
    append: boolean = false
  ) => {
    try {
      if (!append) {
        dispatch({ type: "SET_LOADING", payload: true });
      }

      // Validate filters
      const validation = validateSearchFilters(filters);
      if (!validation.success) {
        throw new Error(
          validation.error.issues[0]?.message ?? "Invalid search filters"
        );
      }

      // Check cache
      const cacheKey = createCacheKey(filters);
      const cached = searchCache.get(cacheKey);
      const now = Date.now();

      if (cached && now - cached.timestamp < CACHE_DURATION && !append) {
        dispatch({
          type: "SET_RESULTS",
          payload: {
            properties: cached.data,
            totalCount: cached.totalCount,
            hasMore: cached.data.length < cached.totalCount,
          },
        });
        return;
      }

      // Build query
      let query = supabase
        .from("properties")
        .select(
          `
          *,
          host:profiles!properties_host_id_fkey(*),
          favorites:user_favorites!user_favorites_property_id_fkey(user_id)
        `
        )
        .eq("is_active", true);

      // Apply filters
      if (filters.location) {
        query = query.or(
          `city.ilike.%${filters.location}%,state.ilike.%${filters.location}%,country.ilike.%${filters.location}%`
        );
      }

      if (filters.minPrice) {
        query = query.gte("price_per_night", filters.minPrice);
      }

      if (filters.maxPrice) {
        query = query.lte("price_per_night", filters.maxPrice);
      }

      if (filters.guests) {
        query = query.gte("max_guests", filters.guests);
      }

      if (filters.bedrooms) {
        query = query.gte("bedrooms", filters.bedrooms);
      }

      if (filters.bathrooms) {
        query = query.gte("bathrooms", filters.bathrooms);
      }

      if (filters.propertyTypes && filters.propertyTypes.length > 0) {
        query = query.in("property_type", filters.propertyTypes);
      }

      if (filters.instantBook) {
        query = query.eq("instant_book", true);
      }

      // Apply amenity filters
      if (filters.essentials && filters.essentials.length > 0) {
        query = query.contains("amenities", filters.essentials);
      }

      // Apply geospatial filters
      if (filters.bounds) {
        query = query
          .gte("latitude", filters.bounds.south)
          .lte("latitude", filters.bounds.north)
          .gte("longitude", filters.bounds.west)
          .lte("longitude", filters.bounds.east);
      }

      // Apply sorting
      switch (filters.sortBy) {
        case "price_low":
          query = query.order("price_per_night", { ascending: true });
          break;
        case "price_high":
          query = query.order("price_per_night", { ascending: false });
          break;
        case "newest":
          query = query.order("created_at", { ascending: false });
          break;
        default:
          query = query.order("created_at", { ascending: false });
      }

      // Pagination
      const page = append ? Math.floor(state.results.length / 20) + 1 : 1;
      const limit = 20;
      const from = (page - 1) * limit;
      const to = from + limit - 1;

      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) throw error;

      // Process results
      const properties = (data || []).map((property) => ({
        ...property,
        average_rating: null, // Will be calculated separately
        review_count: 0,
      })) as Property[];

      // Get ratings for properties
      if (properties.length > 0) {
        const propertyIds = properties.map((p) => p.id);
        const { data: reviews } = await supabase
          .from("reviews")
          .select("property_id, rating")
          .in("property_id", propertyIds)
          .eq("review_type", "guest_to_host");

        // Calculate average ratings
        const ratingsByProperty = (reviews || []).reduce(
          (acc, review) => {
            if (!acc[review.property_id]) {
              acc[review.property_id] = [];
            }
            acc[review.property_id].push(review.rating);
            return acc;
          },
          {} as Record<string, number[]>
        );

        properties.forEach((property) => {
          const ratings = ratingsByProperty[property.id] || [];
          property.average_rating =
            ratings.length > 0
              ? ratings.reduce((sum, rating) => sum + rating, 0) /
                ratings.length
              : null;
          property.review_count = ratings.length;
        });
      }

      // Cache results
      if (!append) {
        searchCache.set(cacheKey, {
          data: properties,
          timestamp: now,
          totalCount: count || 0,
        });
      }

      // Update state
      if (append) {
        dispatch({
          type: "APPEND_RESULTS",
          payload: {
            properties,
            hasMore: properties.length === limit,
          },
        });
      } else {
        dispatch({
          type: "SET_RESULTS",
          payload: {
            properties,
            totalCount: count || 0,
            hasMore: properties.length === limit,
          },
        });

        // Add to search history
        dispatch({ type: "ADD_TO_HISTORY", payload: filters });
      }

      // Track search analytics
      if (user) {
        await trackSearchAnalytics(filters, properties.length);
      }
    } catch (error) {
      console.error("Search error:", error);
      dispatch({
        type: "SET_ERROR",
        payload: error instanceof Error ? error.message : "Search failed",
      });
    }
  };

  // Main search function
  const search = useCallback(
    async (filters?: Partial<SearchFilters>) => {
      const searchFilters = filters
        ? { ...state.filters, ...filters }
        : state.filters;
      await performSearch(searchFilters);
    },
    [state.filters]
  );

  // Load more results
  const loadMore = useCallback(async () => {
    if (state.loading) return;
    await performSearch(state.filters, true);
  }, [state.filters, state.loading, state.results.length]);

  // Clear results
  const clearResults = useCallback(() => {
    dispatch({ type: "CLEAR_RESULTS" });
  }, []);

  // Update map bounds
  const updateMapBounds = useCallback((bounds: MapBounds | null) => {
    dispatch({ type: "SET_MAP_BOUNDS", payload: bounds });
  }, []);

  // Search in map bounds
  const searchInBounds = useCallback(
    async (bounds: MapBounds) => {
      const filtersWithBounds = { ...state.filters, bounds };
      await performSearch(filtersWithBounds);
    },
    [state.filters]
  );

  // Load saved searches
  const loadSavedSearches = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from("saved_searches")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      dispatch({ type: "SET_SAVED_SEARCHES", payload: data || [] });
    } catch (error) {
      console.error("Error loading saved searches:", error);
    }
  };

  // Save search
  const saveSearch = useCallback(
    async (name: string, filters?: SearchFilters) => {
      if (!user) return;

      try {
        const searchFilters = filters || state.filters;
        const { data, error } = await supabase
          .from("saved_searches")
          .insert({
            user_id: user.id,
            name,
            filters: searchFilters,
          })
          .select()
          .single();

        if (error) throw error;

        dispatch({ type: "ADD_SAVED_SEARCH", payload: data });
      } catch (error) {
        console.error("Error saving search:", error);
        throw error;
      }
    },
    [user, state.filters]
  );

  // Delete saved search
  const deleteSavedSearch = useCallback(
    async (id: string) => {
      if (!user) return;

      try {
        const { error } = await supabase
          .from("saved_searches")
          .delete()
          .eq("id", id)
          .eq("user_id", user.id);

        if (error) throw error;

        dispatch({ type: "REMOVE_SAVED_SEARCH", payload: id });
      } catch (error) {
        console.error("Error deleting saved search:", error);
        throw error;
      }
    },
    [user]
  );

  // Apply saved search
  const applySavedSearch = useCallback((savedSearch: SavedSearch) => {
    dispatch({ type: "SET_FILTERS", payload: savedSearch.filters });
    performSearch(savedSearch.filters);
  }, []);

  // Load favorites
  const loadFavorites = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from("user_favorites")
        .select("property_id")
        .eq("user_id", user.id);

      if (error) throw error;

      const favoriteIds = (data || []).map((f) => f.property_id);
      dispatch({ type: "SET_FAVORITES", payload: favoriteIds });
    } catch (error) {
      console.error("Error loading favorites:", error);
    }
  };

  // Toggle favorite
  const toggleFavorite = useCallback(
    async (propertyId: string) => {
      if (!user) return;

      try {
        const isFavorite = state.favorites.includes(propertyId);

        if (isFavorite) {
          const { error } = await supabase
            .from("user_favorites")
            .delete()
            .eq("user_id", user.id)
            .eq("property_id", propertyId);

          if (error) throw error;
        } else {
          const { error } = await supabase.from("user_favorites").insert({
            user_id: user.id,
            property_id: propertyId,
          });

          if (error) throw error;
        }

        dispatch({ type: "TOGGLE_FAVORITE", payload: propertyId });
      } catch (error) {
        console.error("Error toggling favorite:", error);
        throw error;
      }
    },
    [user, state.favorites]
  );

  // Load recommendations
  const loadRecommendations = useCallback(async () => {
    if (!user) return;

    try {
      // Simple recommendation: popular properties
      const { data, error } = await supabase
        .from("properties")
        .select(
          `
          *,
          host:profiles!properties_host_id_fkey(*)
        `
        )
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(10);

      if (error) throw error;

      dispatch({ type: "SET_RECOMMENDATIONS", payload: data || [] });
    } catch (error) {
      console.error("Error loading recommendations:", error);
    }
  }, [user]);

  // Track search analytics
  const trackSearchAnalytics = async (
    filters: SearchFilters,
    resultsCount: number
  ) => {
    if (!user) return;

    try {
      await supabase.from("search_analytics").insert({
        user_id: user.id,
        search_filters: filters,
        results_count: resultsCount,
        session_id: generateSearchId(),
      });
    } catch (error) {
      console.error("Error tracking search analytics:", error);
    }
  };

  // TanStack Query integration helpers
  const invalidateQueryCache = useCallback(() => {
    // This will be called by the enhanced search context
    // Clear local cache when TanStack Query cache is invalidated
    searchCache.clear();
  }, []);

  const syncWithQueryCache = useCallback(
    (queryResults: Property[], totalCount: number) => {
      // Sync local state with TanStack Query results
      dispatch({
        type: "SET_RESULTS",
        payload: {
          properties: queryResults,
          totalCount,
          hasMore: queryResults.length < totalCount,
        },
      });
    },
    []
  );

  // Context value
  const contextValue: SearchContextType = {
    state,
    updateFilters,
    resetFilters,
    search,
    loadMore,
    clearResults,
    updateMapBounds,
    searchInBounds,
    saveSearch,
    deleteSavedSearch,
    applySavedSearch,
    toggleFavorite,
    loadRecommendations,
    isLoading: state.loading,
    hasError: !!state.error,
    canLoadMore: state.results.length > 0 && !state.loading,

    // TanStack Query integration
    invalidateQueryCache,
    syncWithQueryCache,
  };

  return (
    <SearchContext.Provider value={contextValue}>
      {children}
    </SearchContext.Provider>
  );
}

// Hook to use search context
export function useSearch() {
  const context = useContext(SearchContext);
  if (!context) {
    throw new Error("useSearch must be used within a SearchProvider");
  }
  return context;
}
