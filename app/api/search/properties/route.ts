import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { validateSearchRequest } from '@/lib/search-validation';
import { generateSearchId } from '@/lib/search-utils';
import { SearchFilters, SearchResponse } from '@/types/search';

// Force dynamic rendering for this route
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const { searchParams } = new URL(request.url);
    
    // Parse search parameters
    const rawFilters: any = {};
    searchParams.forEach((value, key) => {
      if (key === 'propertyTypes' || key === 'essentials' || key === 'features') {
        rawFilters[key] = value.split(',').filter(Boolean);
      } else if (key === 'guests' || key === 'adults' || key === 'children' || key === 'infants' || 
                 key === 'pets' || key === 'bedrooms' || key === 'bathrooms' || key === 'minPrice' || 
                 key === 'maxPrice' || key === 'radius' || key === 'latitude' || key === 'longitude') {
        rawFilters[key] = parseInt(value, 10);
      } else if (key === 'flexibleDates' || key === 'instantBook' || key === 'superhost') {
        rawFilters[key] = value === 'true';
      } else {
        rawFilters[key] = value;
      }
    });

    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);
    const includeUnavailable = searchParams.get('includeUnavailable') === 'true';

    // Validate request
    const validation = validateSearchRequest({
      filters: rawFilters,
      page,
      limit,
      includeUnavailable,
    });

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid search parameters', details: validation.error.errors },
        { status: 400 }
      );
    }

    const { filters } = validation.data;
    const searchId = generateSearchId();

    // Build base query
    let query = supabase
      .from('properties')
      .select(`
        *,
        host:profiles!properties_host_id_fkey(
          id,
          full_name,
          avatar_url,
          bio,
          is_host
        )
      `, { count: 'exact' })
      .eq('is_active', true);

    // Apply location filters
    if (filters.location) {
      // Use full-text search for better location matching
      query = query.or(`
        search_vector.fts.${filters.location.replace(/[^a-zA-Z0-9\s]/g, '')},
        city.ilike.%${filters.location}%,
        state.ilike.%${filters.location}%,
        country.ilike.%${filters.location}%
      `);
    }

    // Apply geospatial filters
    if (filters.bounds) {
      query = query
        .gte('latitude', filters.bounds.south)
        .lte('latitude', filters.bounds.north)
        .gte('longitude', filters.bounds.west)
        .lte('longitude', filters.bounds.east);
    } else if (filters.latitude && filters.longitude && filters.radius) {
      // Use basic coordinate filtering for now
      const latRange = filters.radius / 111; // Approximate km per degree latitude
      const lngRange = filters.radius / (111 * Math.cos(filters.latitude * Math.PI / 180));
      
      query = query
        .gte('latitude', filters.latitude - latRange)
        .lte('latitude', filters.latitude + latRange)
        .gte('longitude', filters.longitude - lngRange)
        .lte('longitude', filters.longitude + lngRange);
    }

    // Apply capacity filters
    if (filters.guests) {
      query = query.gte('max_guests', filters.guests);
    }

    if (filters.bedrooms) {
      query = query.gte('bedrooms', filters.bedrooms);
    }

    if (filters.bathrooms) {
      query = query.gte('bathrooms', filters.bathrooms);
    }

    // Apply pricing filters
    if (filters.minPrice) {
      query = query.gte('price_per_night', filters.minPrice);
    }

    if (filters.maxPrice) {
      query = query.lte('price_per_night', filters.maxPrice);
    }

    // Apply property type filters
    if (filters.propertyTypes && filters.propertyTypes.length > 0) {
      query = query.in('property_type', filters.propertyTypes);
    }

    // Apply feature filters
    if (filters.instantBook) {
      query = query.eq('instant_book', true);
    }

    // Apply amenity filters using JSONB contains
    if (filters.essentials && filters.essentials.length > 0) {
      // Check if property amenities contain all required essentials
      const amenityConditions = filters.essentials.map(amenity => 
        `amenities @> '["${amenity}"]'`
      ).join(' AND ');
      
      if (amenityConditions) {
        query = query.or(amenityConditions);
      }
    }

    // Apply host filters
    if (filters.superhost) {
      // This would require a superhost field in profiles table
      // For now, we'll use a placeholder condition
      query = query.eq('host.is_host', true);
    }

    // Apply availability filters if dates are provided
    if (filters.checkIn && filters.checkOut && !includeUnavailable) {
      // Check availability using the database function
      const availabilitySubquery = supabase
        .rpc('check_property_availability', {
          property_uuid: 'properties.id',
          check_in_date: filters.checkIn,
          check_out_date: filters.checkOut,
        });
      
      // This is a simplified version - in practice, you'd need to join with availability results
      // For now, we'll exclude properties with conflicting bookings
      const { data: unavailableProperties } = await supabase
        .from('bookings')
        .select('property_id')
        .in('status', ['confirmed', 'pending'])
        .not('check_out', 'lte', filters.checkIn)
        .not('check_in', 'gte', filters.checkOut);

      if (unavailableProperties && unavailableProperties.length > 0) {
        const unavailableIds = unavailableProperties.map(b => b.property_id);
        query = query.not('id', 'in', `(${unavailableIds.join(',')})`);
      }
    }

    // Apply sorting
    switch (filters.sortBy) {
      case 'price_low':
        query = query.order('price_per_night', { ascending: true });
        break;
      case 'price_high':
        query = query.order('price_per_night', { ascending: false });
        break;
      case 'rating':
        // This would require a computed rating field or separate query
        query = query.order('created_at', { ascending: false });
        break;
      case 'distance':
        if (filters.latitude && filters.longitude) {
          // Order by distance - this would need a computed distance field
          query = query.order('created_at', { ascending: false });
        } else {
          query = query.order('created_at', { ascending: false });
        }
        break;
      case 'newest':
        query = query.order('created_at', { ascending: false });
        break;
      default: // relevance
        query = query.order('created_at', { ascending: false });
    }

    // Apply pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    // Execute query
    const { data: properties, error, count } = await query;

    if (error) {
      console.error('Search query error:', error);
      return NextResponse.json(
        { error: 'Search failed', details: error.message },
        { status: 500 }
      );
    }

    // Enhance properties with ratings and additional data
    const enhancedProperties = await Promise.all(
      (properties || []).map(async (property) => {
        // Get average rating and review count
        const { data: reviews } = await supabase
          .from('reviews')
          .select('rating')
          .eq('property_id', property.id)
          .eq('review_type', 'guest_to_host');

        const ratings = reviews || [];
        const averageRating = ratings.length > 0
          ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
          : null;

        // Calculate distance if search center is provided
        let distanceFromSearch;
        if (filters.latitude && filters.longitude && property.latitude && property.longitude) {
          const R = 6371; // Earth's radius in km
          const dLat = (property.latitude - filters.latitude) * Math.PI / 180;
          const dLon = (property.longitude - filters.longitude) * Math.PI / 180;
          const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                   Math.cos(filters.latitude * Math.PI / 180) * Math.cos(property.latitude * Math.PI / 180) *
                   Math.sin(dLon/2) * Math.sin(dLon/2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
          distanceFromSearch = R * c;
        }

        // Calculate total price if dates are provided
        let totalPrice;
        if (filters.checkIn && filters.checkOut) {
          const checkIn = new Date(filters.checkIn);
          const checkOut = new Date(filters.checkOut);
          const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
          
          const baseTotal = property.price_per_night * nights;
          const cleaningFee = property.cleaning_fee || 0;
          const serviceFee = baseTotal * ((property.service_fee_percentage || 0) / 100);
          totalPrice = baseTotal + cleaningFee + serviceFee;
        }

        return {
          ...property,
          average_rating: averageRating,
          review_count: ratings.length,
          distance_from_search: distanceFromSearch,
          total_price: totalPrice,
          is_available_for_dates: true, // Would be calculated based on availability check
        };
      })
    );

    // Generate search suggestions if no results
    let suggestions: string[] = [];
    if (enhancedProperties.length === 0 && filters.location) {
      const { data: similarLocations } = await supabase
        .from('properties')
        .select('city, state')
        .ilike('city', `%${filters.location.split(',')[0]}%`)
        .limit(5);

      suggestions = (similarLocations || [])
        .map(loc => `${loc.city}, ${loc.state}`)
        .filter((value, index, self) => self.indexOf(value) === index);
    }

    const executionTime = Date.now() - startTime;
    const hasMore = (count || 0) > from + limit;

    const response: SearchResponse = {
      data: enhancedProperties,
      count: count || 0,
      hasMore,
      searchId,
      executionTime,
      suggestions: suggestions.length > 0 ? suggestions : undefined,
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Search API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate request body
    const validation = validateSearchRequest(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request body', details: validation.error.errors },
        { status: 400 }
      );
    }

    // For POST requests, we can handle more complex search operations
    // such as saved searches, bulk operations, etc.
    const { filters, page = 1, limit = 20 } = validation.data;

    // Redirect to GET with query parameters for caching benefits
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

    searchParams.set('page', String(page));
    searchParams.set('limit', String(limit));

    const url = new URL('/api/search/properties', request.url);
    url.search = searchParams.toString();

    return NextResponse.redirect(url, 307); // Temporary redirect to preserve POST method
    
  } catch (error) {
    console.error('Search POST API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}