'use client';

import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/components/protected-route';
import { Navbar } from '@/components/navbar';
import { PropertyCard } from '@/components/property-card';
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
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50">
        <Navbar />

        <div className="container mx-auto px-4 py-8">
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-2">Discover Your Next Stay</h1>
            <p className="text-slate-600">Exclusive vacation rentals for our private community</p>
          </div>

          <div className="flex gap-4 mb-8">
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

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="bg-slate-200 h-64 rounded-t-lg"></div>
                  <div className="bg-white p-4 rounded-b-lg space-y-3">
                    <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                    <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProperties.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-slate-500 text-lg">No properties found matching your criteria</p>
            </div>
          ) : (
            <>
              <p className="text-slate-600 mb-4">
                {filteredProperties.length} {filteredProperties.length === 1 ? 'property' : 'properties'} available
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredProperties.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
