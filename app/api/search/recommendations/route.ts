import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { Property, RecommendationsResponse } from "@/types/search";

// Subset of Property fields accessed when generating recommendation reasons
// (Property rows from the untyped Supabase client are `any`).
interface RecommendedProperty {
  id: string;
  city?: string | null;
  property_type?: string | null;
  instant_book?: boolean | null;
  amenities?: string[];
  cleaning_fee?: number | null;
  view_count?: number;
  average_rating?: number | null;
  review_count?: number;
}

// Rows used for preference analysis
interface PreferenceProperty {
  city?: string;
  property_type?: string;
  price_per_night?: number;
  amenities?: unknown;
}

interface SearchHistoryEntry {
  search_filters?: { location?: string } | null;
}

interface RelatedPropertyEntry {
  property?: PreferenceProperty | PreferenceProperty[] | null;
}

// Force dynamic rendering for this route
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "10", 10), 50);
    const category = searchParams.get("category") || "popular";

    // Get user from request headers (optional for recommendations)
    const authHeader = request.headers.get("authorization");
    let user = null;

    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser(token);
      user = authUser;
    }

    let properties: Property[] = [];
    const reasons: Record<string, string[]> = {};

    switch (category) {
      case "popular":
        properties = await getPopularProperties(limit);
        break;

      case "recent":
        properties = await getRecentProperties(limit);
        break;

      case "nearby":
        const lat = parseFloat(searchParams.get("lat") || "0");
        const lng = parseFloat(searchParams.get("lng") || "0");
        if (lat && lng) {
          properties = await getNearbyProperties(lat, lng, limit);
        } else {
          properties = await getPopularProperties(limit);
        }
        break;

      case "similar":
        const propertyId = searchParams.get("propertyId");
        if (propertyId) {
          properties = await getSimilarProperties(propertyId, limit);
        } else {
          properties = await getPopularProperties(limit);
        }
        break;

      case "personalized":
        if (user) {
          properties = await getPersonalizedRecommendations(user.id, limit);
        } else {
          properties = await getPopularProperties(limit);
        }
        break;

      default:
        properties = await getPopularProperties(limit);
    }

    // Generate reasons for recommendations
    properties.forEach((property) => {
      reasons[property.id] = generateReasons(property, category);
    });

    const response: RecommendationsResponse = {
      properties,
      reasons,
      category,
    };

    return NextResponse.json(response);
  } catch (_error) {
    // Error: "Recommendations API error:", error
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Get popular properties based on views and bookings
async function getPopularProperties(limit: number) {
  const { data: properties, error } = await supabase
    .from("properties")
    .select(
      `
      *,
      host:profiles!properties_host_id_fkey(
        id,
        full_name,
        avatar_url,
        bio
      )
    `
    )
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    // Error: "Error fetching popular properties:", error
    return [];
  }

  // Enhance with ratings and view counts
  return await enhanceProperties(properties || []);
}

// Get recently added properties
async function getRecentProperties(limit: number) {
  const { data: properties, error } = await supabase
    .from("properties")
    .select(
      `
      *,
      host:profiles!properties_host_id_fkey(
        id,
        full_name,
        avatar_url,
        bio
      )
    `
    )
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    // Error: "Error fetching recent properties:", error
    return [];
  }

  return await enhanceProperties(properties || []);
}

// Get properties near a location
async function getNearbyProperties(lat: number, lng: number, limit: number) {
  const { data: properties, error } = await supabase
    .rpc("search_properties_within_radius", {
      center_lat: lat,
      center_lng: lng,
      radius_km: 50, // 50km radius
    })
    .limit(limit);

  if (error) {
    // Error: "Error fetching nearby properties:", error
    return [];
  }

  // Get full property details
  if (!properties || properties.length === 0) {
    return [];
  }

  const propertyIds = properties.map(
    (p: unknown) => (p as { property_id: string }).property_id
  );
  const { data: fullProperties, error: detailsError } = await supabase
    .from("properties")
    .select(
      `
      *,
      host:profiles!properties_host_id_fkey(
        id,
        full_name,
        avatar_url,
        bio
      )
    `
    )
    .in("id", propertyIds)
    .eq("is_active", true);

  if (detailsError) {
    // Error: "Error fetching property details:", detailsError
    return [];
  }

  return await enhanceProperties(fullProperties || []);
}

// Get properties similar to a given property
async function getSimilarProperties(propertyId: string, limit: number) {
  // Get the reference property
  const { data: referenceProperty, error: refError } = await supabase
    .from("properties")
    .select("*")
    .eq("id", propertyId)
    .single();

  if (refError || !referenceProperty) {
    return await getPopularProperties(limit);
  }

  // Find similar properties based on location, price range, and property type
  let query = supabase
    .from("properties")
    .select(
      `
      *,
      host:profiles!properties_host_id_fkey(
        id,
        full_name,
        avatar_url,
        bio
      )
    `
    )
    .eq("is_active", true)
    .neq("id", propertyId); // Exclude the reference property

  // Similar location (same city or nearby)
  if (referenceProperty.city) {
    query = query.eq("city", referenceProperty.city);
  }

  // Similar price range (±30%)
  const priceMin = referenceProperty.price_per_night * 0.7;
  const priceMax = referenceProperty.price_per_night * 1.3;
  query = query
    .gte("price_per_night", priceMin)
    .lte("price_per_night", priceMax);

  // Similar property type
  if (referenceProperty.property_type) {
    query = query.eq("property_type", referenceProperty.property_type);
  }

  // Similar capacity
  query = query
    .gte("max_guests", Math.max(1, referenceProperty.max_guests - 2))
    .lte("max_guests", referenceProperty.max_guests + 2);

  const { data: properties, error } = await query.limit(limit);

  if (error) {
    // Error: "Error fetching similar properties:", error
    return await getPopularProperties(limit);
  }

  return await enhanceProperties(properties || []);
}

// Get personalized recommendations based on user behavior
async function getPersonalizedRecommendations(userId: string, limit: number) {
  // Get user's search history and preferences
  const { data: searchHistory } = await supabase
    .from("search_analytics")
    .select("search_filters")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(10);

  // Get user's favorites to understand preferences
  const { data: favorites } = await supabase
    .from("user_favorites")
    .select(
      `
      property:properties(
        city,
        state,
        property_type,
        price_per_night,
        amenities
      )
    `
    )
    .eq("user_id", userId);

  // Get user's booking history
  const { data: bookings } = await supabase
    .from("bookings")
    .select(
      `
      property:properties(
        city,
        state,
        property_type,
        price_per_night,
        amenities
      )
    `
    )
    .eq("guest_id", userId);

  // Analyze preferences
  const preferences = analyzeUserPreferences(
    searchHistory || [],
    favorites || [],
    bookings || []
  );

  // Build query based on preferences
  let query = supabase
    .from("properties")
    .select(
      `
      *,
      host:profiles!properties_host_id_fkey(
        id,
        full_name,
        avatar_url,
        bio
      )
    `
    )
    .eq("is_active", true);

  // Apply preference filters
  if (preferences.preferredLocations.length > 0) {
    query = query.in("city", preferences.preferredLocations);
  }

  if (preferences.priceRange.min > 0 || preferences.priceRange.max < 10000) {
    query = query
      .gte("price_per_night", preferences.priceRange.min)
      .lte("price_per_night", preferences.priceRange.max);
  }

  if (preferences.propertyTypes.length > 0) {
    query = query.in("property_type", preferences.propertyTypes);
  }

  const { data: properties, error } = await query
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    // Error: "Error fetching personalized recommendations:", error
    return await getPopularProperties(limit);
  }

  return await enhanceProperties(properties || []);
}

// Enhance properties with ratings and additional data
async function enhanceProperties(properties: Property[]) {
  return await Promise.all(
    properties.map(async (property) => {
      // Get average rating and review count
      const { data: reviews } = await supabase
        .from("reviews")
        .select("rating")
        .eq("property_id", property.id)
        .eq("review_type", "guest_to_host");

      const ratings = reviews || [];
      const averageRating =
        ratings.length > 0
          ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
          : null;

      // Get view count
      const { count: viewCount } = await supabase
        .from("property_views")
        .select("*", { count: "exact", head: true })
        .eq("property_id", property.id);

      return {
        ...property,
        average_rating: averageRating,
        review_count: ratings.length,
        view_count: viewCount || 0,
      };
    })
  );
}

// Analyze user preferences from history
function analyzeUserPreferences(
  searchHistory: SearchHistoryEntry[],
  favorites: RelatedPropertyEntry[],
  bookings: RelatedPropertyEntry[]
) {
  const preferences = {
    preferredLocations: [] as string[],
    priceRange: { min: 0, max: 10000 },
    propertyTypes: [] as string[],
    favoriteAmenities: [] as string[],
  };

  // Analyze search history
  if (searchHistory) {
    searchHistory.forEach((search) => {
      const filters = search.search_filters;
      if (filters?.location) {
        const city = filters.location.split(",")[0].trim();
        if (!preferences.preferredLocations.includes(city)) {
          preferences.preferredLocations.push(city);
        }
      }
    });
  }

  // Analyze favorites and bookings
  const allProperties = [
    ...(favorites || [])
      .map((f) => (Array.isArray(f.property) ? f.property[0] : f.property))
      .filter((p): p is PreferenceProperty => Boolean(p)),
    ...(bookings || [])
      .map((b) => (Array.isArray(b.property) ? b.property[0] : b.property))
      .filter((p): p is PreferenceProperty => Boolean(p)),
  ];

  if (allProperties.length > 0) {
    // Extract preferred locations
    allProperties.forEach((property) => {
      if (
        property.city &&
        !preferences.preferredLocations.includes(property.city)
      ) {
        preferences.preferredLocations.push(property.city);
      }
    });

    // Calculate price range
    const prices = allProperties
      .map((p) => p.price_per_night)
      .filter((price): price is number => typeof price === "number");
    if (prices.length > 0) {
      preferences.priceRange.min = Math.min(...prices) * 0.8;
      preferences.priceRange.max = Math.max(...prices) * 1.2;
    }

    // Extract property types
    allProperties.forEach((property) => {
      if (
        property.property_type &&
        !preferences.propertyTypes.includes(property.property_type)
      ) {
        preferences.propertyTypes.push(property.property_type);
      }
    });

    // Extract favorite amenities
    allProperties.forEach((property) => {
      if (property.amenities && Array.isArray(property.amenities)) {
        property.amenities.forEach((amenity: string) => {
          if (!preferences.favoriteAmenities.includes(amenity)) {
            preferences.favoriteAmenities.push(amenity);
          }
        });
      }
    });
  }

  return preferences;
}

// Generate reasons for recommendations
function generateReasons(
  property: RecommendedProperty,
  category: string
): string[] {
  const reasons: string[] = [];

  switch (category) {
    case "popular":
      if ((property.view_count ?? 0) > 100) {
        reasons.push("Highly viewed");
      }
      if ((property.average_rating ?? 0) >= 4.5) {
        reasons.push("Excellent rating");
      }
      if ((property.review_count ?? 0) > 10) {
        reasons.push("Many positive reviews");
      }
      break;

    case "recent":
      reasons.push("Recently added");
      if (property.instant_book) {
        reasons.push("Instant book available");
      }
      break;

    case "nearby":
      reasons.push("Close to your location");
      if ((property.average_rating ?? 0) >= 4.0) {
        reasons.push("Well-rated nearby option");
      }
      break;

    case "similar":
      reasons.push("Similar to properties you viewed");
      if (property.property_type) {
        reasons.push(`Same property type`);
      }
      break;

    case "personalized":
      reasons.push("Based on your preferences");
      if (property.city) {
        reasons.push("In your preferred location");
      }
      break;
  }

  // Add general reasons
  if (property.amenities && property.amenities.includes("WiFi")) {
    reasons.push("WiFi included");
  }

  if (property.cleaning_fee === 0) {
    reasons.push("No cleaning fee");
  }

  return reasons.slice(0, 3); // Limit to 3 reasons
}
