'use client';

import { useEffect, useState } from 'react';
import { Property } from '@/types';
import { supabase } from '@/lib/supabase';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, SlidersHorizontal } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { ViewToggle } from '@/components/view-toggle';
import { PropertyGrid } from '@/components/property-grid';
import { PropertyList } from '@/components/property-list';
import { useViewPreference } from '@/hooks/use-view-preference';

export default function HomePage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    minPrice: 0,
    maxPrice: 1000,
    bedrooms: 0,
    bathrooms: 0,
    guests: 1,
  });

  const { viewType, setViewType, isLoaded } = useViewPreference('grid');

  useEffect(() => {
    loadProperties();
  }, []);

  async function loadProperties() {
    // Check if we're in development mode with mock auth
    const mockUser = localStorage.getItem('mock_user');
    
    if (mockUser) {
      // Skip Supabase and use mock data directly
      console.log('Using mock data for development');
      const { mockProperties } = await import('@/lib/mock-auth');
      setProperties(mockProperties as Property[]);
      setLoading(false);
      return;
    }

    try {
      let query = supabase
        .from('properties')
        .select(`
          *,
          host:profiles!properties_host_id_fkey(*)
        `)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) throw error;

      const propertiesWithRatings = await Promise.all(
        (data || []).map(async (property) => {
          const { data: reviews } = await supabase
            .from('reviews')
            .select('rating')
            .eq('property_id', property.id)
            .eq('review_type', 'guest_to_host');

          const ratings = reviews || [];
          const average_rating = ratings.length > 0
            ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
            : null;

          return {
            ...property,
            average_rating,
            review_count: ratings.length,
          };
        })
      );

      setProperties(propertiesWithRatings as Property[]);
    } catch (error) {
      console.error('Error loading properties:', error);
      // Fallback to mock data for development
      const { mockProperties } = await import('@/lib/mock-auth');
      setProperties(mockProperties as Property[]);
    } finally {
      setLoading(false);
    }
  }

  const filteredProperties = properties.filter((property) => {
    const matchesSearch = searchQuery === '' ||
      property.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      property.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      property.state.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesPrice = property.price_per_night >= filters.minPrice &&
      property.price_per_night <= filters.maxPrice;

    const matchesBedrooms = filters.bedrooms === 0 || property.bedrooms >= filters.bedrooms;
    const matchesBathrooms = filters.bathrooms === 0 || property.bathrooms >= filters.bathrooms;
    const matchesGuests = property.max_guests >= filters.guests;

    return matchesSearch && matchesPrice && matchesBedrooms && matchesBathrooms && matchesGuests;
  });

  return (
    <div className="bg-slate-50">
      <div className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Discover Your Next Stay</h1>
          <p className="text-slate-600">Exclusive vacation rentals for our private community</p>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-5 w-5" />
            <Input
              placeholder="Search by location or property name..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="gap-2">
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Filters</SheetTitle>
                <SheetDescription>
                  Refine your search results
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-6 mt-6">
                <div className="space-y-2">
                  <Label>Price Range (per night)</Label>
                  <div className="flex items-center gap-4">
                    <Input
                      type="number"
                      placeholder="Min"
                      value={filters.minPrice}
                      onChange={(e) => setFilters({ ...filters, minPrice: Number(e.target.value) })}
                    />
                    <span>-</span>
                    <Input
                      type="number"
                      placeholder="Max"
                      value={filters.maxPrice}
                      onChange={(e) => setFilters({ ...filters, maxPrice: Number(e.target.value) })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Guests: {filters.guests}</Label>
                  <Slider
                    value={[filters.guests]}
                    onValueChange={(value) => setFilters({ ...filters, guests: value[0] })}
                    max={20}
                    min={1}
                    step={1}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Bedrooms: {filters.bedrooms === 0 ? 'Any' : filters.bedrooms}</Label>
                  <Slider
                    value={[filters.bedrooms]}
                    onValueChange={(value) => setFilters({ ...filters, bedrooms: value[0] })}
                    max={10}
                    min={0}
                    step={1}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Bathrooms: {filters.bathrooms === 0 ? 'Any' : filters.bathrooms}</Label>
                  <Slider
                    value={[filters.bathrooms]}
                    onValueChange={(value) => setFilters({ ...filters, bathrooms: value[0] })}
                    max={10}
                    min={0}
                    step={0.5}
                  />
                </div>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setFilters({
                    minPrice: 0,
                    maxPrice: 1000,
                    bedrooms: 0,
                    bathrooms: 0,
                    guests: 1,
                  })}
                >
                  Reset Filters
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Results Header with View Toggle */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-slate-600">
              {filteredProperties.length} {filteredProperties.length === 1 ? 'property' : 'properties'} available
            </p>
          </div>
          {isLoaded && (
            <ViewToggle 
              currentView={viewType} 
              onViewChange={setViewType}
            />
          )}
        </div>

        {/* Property Display */}
        {viewType === 'grid' ? (
          <PropertyGrid 
            properties={filteredProperties}
            loading={loading}
          />
        ) : (
          <PropertyList 
            properties={filteredProperties}
            loading={loading}
          />
        )}
      </div>
    </div>
  );
}
