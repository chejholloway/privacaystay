'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ProtectedRoute } from '@/components/protected-route';
import { AdvancedSearch } from '@/components/search/advanced-search';
import { SearchResults } from '@/components/search/search-results';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Search,
  Bookmark,
  History,
  TrendingUp,
  MapPin,
  Calendar,
  Users
} from 'lucide-react';
import { Property } from '@/types';
import { SearchFilters, SearchResponse, DEFAULT_SEARCH_FILTERS } from '@/types/search';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/auth-context';
import { supabase } from '@/lib/supabase';

export default function SearchPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();

  const [filters, setFilters] = useState<SearchFilters>(() => {
    // Initialize filters from URL params
    const initialFilters = { ...DEFAULT_SEARCH_FILTERS };
    
    // Parse URL parameters
    const location = searchParams.get('location');
    const checkIn = searchParams.get('checkIn');
    const checkOut = searchParams.get('checkOut');
    const guests = searchParams.get('guests');
    const adults = searchParams.get('adults');
    const children = searchParams.get('children');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const propertyTypes = searchParams.get('propertyTypes');
    const sortBy = searchParams.get('sortBy');
    const viewType = searchParams.get('viewType');

    if (location) initialFilters.location = location;
    if (checkIn) initialFilters.checkIn = checkIn;
    if (checkOut) initialFilters.checkOut = checkOut;
    if (guests) initialFilters.guests = parseInt(guests, 10);
    if (adults) initialFilters.adults = parseInt(adults, 10);
    if (children) initialFilters.children = parseInt(children, 10);
    if (minPrice) initialFilters.minPrice = parseInt(minPrice, 10);
    if (maxPrice) initialFilters.maxPrice = parseInt(maxPrice, 10);
    if (propertyTypes) initialFilters.propertyTypes = propertyTypes.split(',');
    if (sortBy) initialFilters.sortBy = sortBy as any;
    if (viewType) initialFilters.viewType = viewType as any;

    return initialFilters;
  });

  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchResponse, setSearchResponse] = useState<SearchResponse | null>(null);
  const [savedSearches, setSavedSearches] = useState<any[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [popularDestinations] = useState([
    'San Francisco, CA',
    'New York, NY',
    'Los Angeles, CA',
    'Miami, FL',
    'Austin, TX',
    'Seattle, WA'
  ]);

  // Load initial data
  useEffect(() => {
    loadSavedSearches();
    loadRecentSearches();
    
    // Perform search if there are URL parameters
    const hasSearchParams = searchParams.toString().length > 0;
    if (hasSearchParams) {
      performSearch();
    }
  }, []); // Only run on mount

  // Update URL when filters change
  useEffect(() => {
    updateURL();
  }, [filters]);

  const updateURL = () => {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        if (Array.isArray(value)) {
          if (value.length > 0) {
            params.set(key, value.join(','));
          }
        } else {
          params.set(key, String(value));
        }
      }
    });

    const newURL = params.toString() ? `/search?${params.toString()}` : '/search';
    router.replace(newURL, { scroll: false });
  };

  const loadSavedSearches = async () => {
    if (!user) return;

    try {
      const response = await fetch('/api/search/saved');
      if (response.ok) {
        const data = await response.json();
        setSavedSearches(data);
      }
    } catch (error) {
      console.error('Error loading saved searches:', error);
    }
  };

  const loadRecentSearches = () => {
    try {
      const recent = localStorage.getItem('recentSearches');
      if (recent) {
        setRecentSearches(JSON.parse(recent));
      }
    } catch (error) {
      console.error('Error loading recent searches:', error);
    }
  };

  const saveRecentSearch = (searchTerm: string) => {
    if (!searchTerm.trim()) return;

    try {
      const recent = [...recentSearches];
      const index = recent.indexOf(searchTerm);
      
      if (index > -1) {
        recent.splice(index, 1);
      }
      
      recent.unshift(searchTerm);
      const updatedRecent = recent.slice(0, 5); // Keep only 5 recent searches
      
      setRecentSearches(updatedRecent);
      localStorage.setItem('recentSearches', JSON.stringify(updatedRecent));
    } catch (error) {
      console.error('Error saving recent search:', error);
    }
  };

  const performSearch = useCallback(async () => {
    setLoading(true);
    
    try {
      // Save to recent searches if location is provided
      if (filters.location) {
        saveRecentSearch(filters.location);
      }

      // Build search parameters
      const searchParams = new URLSearchParams();
      
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          if (Array.isArray(value)) {
            if (value.length > 0) {
              searchParams.set(key, value.join(','));
            }
          } else {
            searchParams.set(key, String(value));
          }
        }
      });

      // Perform search
      const response = await fetch(`/api/search/properties?${searchParams.toString()}`);
      
      if (!response.ok) {
        throw new Error('Search failed');
      }

      const data: SearchResponse = await response.json();
      
      setProperties(data.data);
      setSearchResponse(data);

      // Show suggestions if no results
      if (data.data.length === 0 && data.suggestions) {
        toast({
          title: 'No results found',
          description: `Try searching for: ${data.suggestions.join(', ')}`,
        });
      }

    } catch (error) {
      console.error('Search error:', error);
      toast({
        variant: 'destructive',
        title: 'Search failed',
        description: 'Please try again or adjust your search criteria.',
      });
      setProperties([]);
      setSearchResponse(null);
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  const handleFiltersChange = (newFilters: SearchFilters) => {
    setFilters(newFilters);
  };

  const handleSearch = () => {
    performSearch();
  };

  const handleLoadMore = async () => {
    if (!searchResponse?.hasMore) return;

    setLoading(true);
    
    try {
      const searchParams = new URLSearchParams();
      
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          if (Array.isArray(value)) {
            if (value.length > 0) {
              searchParams.set(key, value.join(','));
            }
          } else {
            searchParams.set(key, String(value));
          }
        }
      });

      // Add page parameter for pagination
      const currentPage = Math.floor(properties.length / 20) + 1;
      searchParams.set('page', String(currentPage + 1));

      const response = await fetch(`/api/search/properties?${searchParams.toString()}`);
      
      if (!response.ok) {
        throw new Error('Load more failed');
      }

      const data: SearchResponse = await response.json();
      
      setProperties(prev => [...prev, ...data.data]);
      setSearchResponse(data);

    } catch (error) {
      console.error('Load more error:', error);
      toast({
        variant: 'destructive',
        title: 'Failed to load more',
        description: 'Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSavedSearchClick = (savedSearch: any) => {
    setFilters(savedSearch.filters);
    performSearch();
  };

  const handleRecentSearchClick = (location: string) => {
    setFilters({ ...filters, location });
    performSearch();
  };

  const handlePopularDestinationClick = (destination: string) => {
    setFilters({ ...filters, location: destination });
    performSearch();
  };

  const saveCurrentSearch = async () => {
    if (!user || !filters.location) {
      toast({
        variant: 'destructive',
        title: 'Cannot save search',
        description: 'Please log in and enter a location to save this search.',
      });
      return;
    }

    try {
      const response = await fetch('/api/search/saved', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: `Search in ${filters.location}`,
          filters,
        }),
      });

      if (response.ok) {
        toast({
          title: 'Search saved',
          description: 'You can access this search from your saved searches.',
        });
        loadSavedSearches();
      } else {
        throw new Error('Failed to save search');
      }
    } catch (error) {
      console.error('Error saving search:', error);
      toast({
        variant: 'destructive',
        title: 'Failed to save search',
        description: 'Please try again.',
      });
    }
  };

  const hasActiveSearch = properties.length > 0 || loading;

  return (
    <ProtectedRoute>
      <div className="bg-slate-50 min-h-screen">
        <div className="container mx-auto px-4 py-8">
          {/* Search Interface */}
          <AdvancedSearch
            filters={filters}
            onFiltersChange={handleFiltersChange}
            onSearch={handleSearch}
            loading={loading}
            resultCount={searchResponse?.count || 0}
            className="mb-8"
          />

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar */}
            <div className="lg:col-span-1 space-y-6">
              {/* Save Search */}
              {hasActiveSearch && user && (
                <Card>
                  <CardContent className="p-4">
                    <Button
                      onClick={saveCurrentSearch}
                      variant="outline"
                      className="w-full"
                    >
                      <Bookmark className="mr-2 h-4 w-4" />
                      Save Search
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Saved Searches */}
              {savedSearches.length > 0 && (
                <Card>
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-3 flex items-center gap-2">
                      <Bookmark className="h-4 w-4" />
                      Saved Searches
                    </h3>
                    <div className="space-y-2">
                      {savedSearches.slice(0, 5).map((search) => (
                        <button
                          key={search.id}
                          onClick={() => handleSavedSearchClick(search)}
                          className="w-full text-left p-2 rounded hover:bg-slate-50 transition-colors"
                        >
                          <div className="font-medium text-sm">{search.name}</div>
                          <div className="text-xs text-slate-500">
                            {search.filters.location || 'Any location'}
                          </div>
                        </button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Recent Searches */}
              {recentSearches.length > 0 && (
                <Card>
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-3 flex items-center gap-2">
                      <History className="h-4 w-4" />
                      Recent Searches
                    </h3>
                    <div className="space-y-2">
                      {recentSearches.map((location, index) => (
                        <button
                          key={index}
                          onClick={() => handleRecentSearchClick(location)}
                          className="w-full text-left p-2 rounded hover:bg-slate-50 transition-colors flex items-center gap-2"
                        >
                          <MapPin className="h-3 w-3 text-slate-400" />
                          <span className="text-sm">{location}</span>
                        </button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Popular Destinations */}
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Popular Destinations
                  </h3>
                  <div className="space-y-2">
                    {popularDestinations.map((destination, index) => (
                      <button
                        key={index}
                        onClick={() => handlePopularDestinationClick(destination)}
                        className="w-full text-left p-2 rounded hover:bg-slate-50 transition-colors flex items-center gap-2"
                      >
                        <MapPin className="h-3 w-3 text-slate-400" />
                        <span className="text-sm">{destination}</span>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-3">
              {hasActiveSearch ? (
                <SearchResults
                  properties={properties}
                  filters={filters}
                  onFiltersChange={handleFiltersChange}
                  loading={loading}
                  hasMore={searchResponse?.hasMore}
                  onLoadMore={handleLoadMore}
                  totalCount={searchResponse?.count}
                />
              ) : (
                /* Welcome State */
                <div className="text-center py-12">
                  <div className="max-w-md mx-auto">
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Search className="h-8 w-8 text-primary" />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900 mb-4">
                      Find your perfect stay
                    </h2>
                    <p className="text-slate-600 mb-8">
                      Search through thousands of unique properties and find the perfect place for your next trip.
                    </p>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                          <MapPin className="h-6 w-6 text-blue-600" />
                        </div>
                        <span className="font-medium">Choose Location</span>
                        <span className="text-slate-500 text-center">Search by city, landmark, or address</span>
                      </div>
                      
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                          <Calendar className="h-6 w-6 text-green-600" />
                        </div>
                        <span className="font-medium">Select Dates</span>
                        <span className="text-slate-500 text-center">Pick your check-in and check-out dates</span>
                      </div>
                      
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                          <Users className="h-6 w-6 text-purple-600" />
                        </div>
                        <span className="font-medium">Add Guests</span>
                        <span className="text-slate-500 text-center">Specify number of guests and pets</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}