import { NextRequest, NextResponse } from "next/server";
import { SearchFilters, Property } from "@/types";
import { PropertyTypeSchema } from "@/lib/search-validation";
import { z } from "zod";

type PropertyType = z.infer<typeof PropertyTypeSchema>;

// Mock property data for development
const mockProperties: Property[] = [
  {
    id: "1",
    host_id: "host1",
    title: "Cozy Downtown Apartment",
    description:
      "A beautiful apartment in the heart of the city with modern amenities and stunning views.",
    address: "123 Main St",
    city: "San Francisco",
    state: "CA",
    country: "USA",
    postal_code: "94102",
    latitude: 37.7749,
    longitude: -122.4194,
    price_per_night: 150,
    max_guests: 4,
    bedrooms: 2,
    bathrooms: 1,
    amenities: ["WiFi", "Kitchen", "Air Conditioning", "Heating"],
    images: [
      "https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1457842/pexels-photo-1457842.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    is_active: true,
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
    average_rating: 4.5,
    review_count: 23,
  },
  {
    id: "2",
    host_id: "host2",
    title: "Luxury Beach House",
    description:
      "Stunning beachfront property with private access to the beach and panoramic ocean views.",
    address: "456 Ocean Ave",
    city: "Malibu",
    state: "CA",
    country: "USA",
    postal_code: "90265",
    latitude: 34.0259,
    longitude: -118.7798,
    price_per_night: 350,
    max_guests: 8,
    bedrooms: 4,
    bathrooms: 3,
    amenities: ["WiFi", "Kitchen", "Pool", "Hot Tub", "Beach Access"],
    images: [
      "https://images.pexels.com/photos/1396132/pexels-photo-1396132.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1457843/pexels-photo-1457843.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    is_active: true,
    created_at: "2024-01-02T00:00:00Z",
    updated_at: "2024-01-02T00:00:00Z",
    average_rating: 4.8,
    review_count: 45,
  },
  {
    id: "3",
    host_id: "host3",
    title: "Mountain Cabin Retreat",
    description:
      "Peaceful cabin nestled in the mountains, perfect for a quiet getaway with nature.",
    address: "789 Mountain Rd",
    city: "Aspen",
    state: "CO",
    country: "USA",
    postal_code: "81611",
    latitude: 39.1911,
    longitude: -106.8175,
    price_per_night: 200,
    max_guests: 6,
    bedrooms: 3,
    bathrooms: 2,
    amenities: [
      "WiFi",
      "Kitchen",
      "Fireplace",
      "Mountain View",
      "Hiking Trails",
    ],
    images: [
      "https://images.pexels.com/photos/1396133/pexels-photo-1396133.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1457844/pexels-photo-1457844.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    is_active: true,
    created_at: "2024-01-03T00:00:00Z",
    updated_at: "2024-01-03T00:00:00Z",
    average_rating: 4.6,
    review_count: 18,
  },
  {
    id: "4",
    host_id: "host4",
    title: "Modern City Loft",
    description:
      "Stylish loft in the trendy arts district with exposed brick and industrial design.",
    address: "321 Arts St",
    city: "New York",
    state: "NY",
    country: "USA",
    postal_code: "10013",
    latitude: 40.7128,
    longitude: -74.006,
    price_per_night: 180,
    max_guests: 3,
    bedrooms: 1,
    bathrooms: 1,
    amenities: [
      "WiFi",
      "Kitchen",
      "Air Conditioning",
      "City View",
      "Gym Access",
    ],
    images: [
      "https://images.pexels.com/photos/1396134/pexels-photo-1396134.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1457845/pexels-photo-1457845.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    is_active: true,
    created_at: "2024-01-04T00:00:00Z",
    updated_at: "2024-01-04T00:00:00Z",
    average_rating: 4.3,
    review_count: 31,
  },
  {
    id: "5",
    host_id: "host5",
    title: "Charming Garden Cottage",
    description:
      "Quaint cottage surrounded by beautiful gardens, perfect for a romantic getaway.",
    address: "654 Garden Lane",
    city: "Napa",
    state: "CA",
    country: "USA",
    postal_code: "94558",
    latitude: 38.2975,
    longitude: -122.2869,
    price_per_night: 120,
    max_guests: 2,
    bedrooms: 1,
    bathrooms: 1,
    amenities: ["WiFi", "Kitchen", "Garden", "Wine Tasting", "Fireplace"],
    images: [
      "https://images.pexels.com/photos/1396135/pexels-photo-1396135.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1457846/pexels-photo-1457846.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    is_active: true,
    created_at: "2024-01-05T00:00:00Z",
    updated_at: "2024-01-05T00:00:00Z",
    average_rating: 4.7,
    review_count: 12,
  },
  {
    id: "6",
    host_id: "host6",
    title: "Spacious Family Home",
    description:
      "Large family-friendly home with backyard, perfect for group stays and gatherings.",
    address: "987 Family Dr",
    city: "Austin",
    state: "TX",
    country: "USA",
    postal_code: "78701",
    latitude: 30.2672,
    longitude: -97.7431,
    price_per_night: 250,
    max_guests: 10,
    bedrooms: 5,
    bathrooms: 3,
    amenities: ["WiFi", "Kitchen", "Backyard", "BBQ Grill", "Game Room"],
    images: [
      "https://images.pexels.com/photos/1396136/pexels-photo-1396136.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1457847/pexels-photo-1457847.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    is_active: true,
    created_at: "2024-01-06T00:00:00Z",
    updated_at: "2024-01-06T00:00:00Z",
    average_rating: 4.4,
    review_count: 27,
  },
  {
    id: "7",
    host_id: "host7",
    title: "Historic Brownstone",
    description:
      "Beautiful historic brownstone with original details and modern updates.",
    address: "147 Historic Ave",
    city: "Boston",
    state: "MA",
    country: "USA",
    postal_code: "02101",
    latitude: 42.3601,
    longitude: -71.0589,
    price_per_night: 220,
    max_guests: 6,
    bedrooms: 3,
    bathrooms: 2,
    amenities: [
      "WiFi",
      "Kitchen",
      "Historic Details",
      "City Center",
      "Parking",
    ],
    images: [
      "https://images.pexels.com/photos/1396137/pexels-photo-1396137.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1457848/pexels-photo-1457848.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    is_active: true,
    created_at: "2024-01-07T00:00:00Z",
    updated_at: "2024-01-07T00:00:00Z",
    average_rating: 4.5,
    review_count: 19,
  },
  {
    id: "8",
    host_id: "host8",
    title: "Waterfront Condo",
    description:
      "Modern condo with stunning waterfront views and luxury amenities.",
    address: "258 Waterfront Blvd",
    city: "Miami",
    state: "FL",
    country: "USA",
    postal_code: "33101",
    latitude: 25.7617,
    longitude: -80.1918,
    price_per_night: 300,
    max_guests: 4,
    bedrooms: 2,
    bathrooms: 2,
    amenities: ["WiFi", "Kitchen", "Pool", "Gym", "Waterfront View"],
    images: [
      "https://images.pexels.com/photos/1396138/pexels-photo-1396138.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1457849/pexels-photo-1457849.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    is_active: true,
    created_at: "2024-01-08T00:00:00Z",
    updated_at: "2024-01-08T00:00:00Z",
    average_rating: 4.6,
    review_count: 33,
  },
  {
    id: "9",
    host_id: "host9",
    title: "Desert Villa",
    description:
      "Luxurious desert villa with pool and stunning desert landscape views.",
    address: "369 Desert View Rd",
    city: "Scottsdale",
    state: "AZ",
    country: "USA",
    postal_code: "85251",
    latitude: 33.4942,
    longitude: -111.9261,
    price_per_night: 280,
    max_guests: 8,
    bedrooms: 4,
    bathrooms: 3,
    amenities: ["WiFi", "Kitchen", "Pool", "Desert View", "Spa"],
    images: [
      "https://images.pexels.com/photos/1396139/pexels-photo-1396139.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1457850/pexels-photo-1457850.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    is_active: true,
    created_at: "2024-01-09T00:00:00Z",
    updated_at: "2024-01-09T00:00:00Z",
    average_rating: 4.8,
    review_count: 41,
  },
  {
    id: "10",
    host_id: "host10",
    title: "Lakeside Cabin",
    description:
      "Cozy lakeside cabin perfect for fishing, kayaking, and peaceful relaxation.",
    address: "741 Lake Shore Dr",
    city: "Lake Tahoe",
    state: "CA",
    country: "USA",
    postal_code: "96150",
    latitude: 39.0968,
    longitude: -120.0324,
    price_per_night: 190,
    max_guests: 5,
    bedrooms: 2,
    bathrooms: 1,
    amenities: ["WiFi", "Kitchen", "Lake Access", "Kayaks", "Fire Pit"],
    images: [
      "https://images.pexels.com/photos/1396140/pexels-photo-1396140.jpeg?auto=compress&cs=tinysrgb&w=800",
      "https://images.pexels.com/photos/1457851/pexels-photo-1457851.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    is_active: true,
    created_at: "2024-01-10T00:00:00Z",
    updated_at: "2024-01-10T00:00:00Z",
    average_rating: 4.4,
    review_count: 16,
  },
  // Add more properties to test pagination
  {
    id: "11",
    host_id: "host11",
    title: "Urban Studio",
    description: "Compact but stylish studio in the heart of downtown.",
    address: "852 Urban St",
    city: "Seattle",
    state: "WA",
    country: "USA",
    postal_code: "98101",
    latitude: 47.6062,
    longitude: -122.3321,
    price_per_night: 95,
    max_guests: 2,
    bedrooms: 1,
    bathrooms: 1,
    amenities: ["WiFi", "Kitchen", "City View", "Public Transit"],
    images: [
      "https://images.pexels.com/photos/1396141/pexels-photo-1396141.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    is_active: true,
    created_at: "2024-01-11T00:00:00Z",
    updated_at: "2024-01-11T00:00:00Z",
    average_rating: 4.2,
    review_count: 8,
  },
  {
    id: "12",
    host_id: "host12",
    title: "Countryside Farmhouse",
    description: "Rustic farmhouse surrounded by rolling hills and farmland.",
    address: "963 Country Rd",
    city: "Nashville",
    state: "TN",
    country: "USA",
    postal_code: "37201",
    latitude: 36.1627,
    longitude: -86.7816,
    price_per_night: 160,
    max_guests: 7,
    bedrooms: 3,
    bathrooms: 2,
    amenities: ["WiFi", "Kitchen", "Farm Views", "Fire Pit", "Hiking"],
    images: [
      "https://images.pexels.com/photos/1396142/pexels-photo-1396142.jpeg?auto=compress&cs=tinysrgb&w=800",
    ],
    is_active: true,
    created_at: "2024-01-12T00:00:00Z",
    updated_at: "2024-01-12T00:00:00Z",
    average_rating: 4.5,
    review_count: 22,
  },
];

function filterProperties(
  properties: Property[],
  filters: SearchFilters
): Property[] {
  return properties.filter((property) => {
    // Location filter
    if (filters.location) {
      const location = filters.location.toLowerCase();
      const matchesLocation =
        property.city.toLowerCase().includes(location) ||
        property.state.toLowerCase().includes(location) ||
        property.title.toLowerCase().includes(location) ||
        property.description.toLowerCase().includes(location);

      if (!matchesLocation) {
        return false;
      }
    }

    // Price filter
    if (filters.minPrice && property.price_per_night < filters.minPrice) {
      return false;
    }
    if (filters.maxPrice && property.price_per_night > filters.maxPrice) {
      return false;
    }

    // Guest filter
    if (filters.guests && property.max_guests < filters.guests) {
      return false;
    }

    // Bedroom filter
    if (filters.bedrooms && property.bedrooms < filters.bedrooms) {
      return false;
    }

    // Bathroom filter
    if (filters.bathrooms && property.bathrooms < filters.bathrooms) {
      return false;
    }

    // Property type filter
    if (filters.propertyTypes && filters.propertyTypes.length > 0) {
      // For now, we'll just check if the title contains any property type keywords
      const propertyTypeMatch = filters.propertyTypes.some(
        (type) =>
          property.title.toLowerCase().includes(type.toLowerCase()) ||
          property.description.toLowerCase().includes(type.toLowerCase())
      );
      if (!propertyTypeMatch) {
        return false;
      }
    }

    // Amenity filters
    if (filters.essentials && filters.essentials.length > 0) {
      const hasEssentials = filters.essentials.some((amenity) =>
        property.amenities.some((propAmenity) =>
          propAmenity.toLowerCase().includes(amenity.toLowerCase())
        )
      );
      if (!hasEssentials) {
        return false;
      }
    }

    return true;
  });
}

function sortProperties(
  properties: Property[],
  sortBy: SearchFilters["sortBy"]
): Property[] {
  const sorted = [...properties];

  switch (sortBy) {
    case "price_low":
      return sorted.sort((a, b) => a.price_per_night - b.price_per_night);
    case "price_high":
      return sorted.sort((a, b) => b.price_per_night - a.price_per_night);
    case "rating":
      return sorted.sort(
        (a, b) => (b.average_rating || 0) - (a.average_rating || 0)
      );
    case "newest":
      return sorted.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    case "relevance":
    default:
      return sorted; // Keep original order for relevance
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Parse filters from search params
    const filters: SearchFilters = {
      location: searchParams.get("location") || undefined,
      minPrice: searchParams.get("minPrice")
        ? parseInt(searchParams.get("minPrice")!)
        : undefined,
      maxPrice: searchParams.get("maxPrice")
        ? parseInt(searchParams.get("maxPrice")!)
        : undefined,
      guests: parseInt(searchParams.get("guests") || "1"),
      adults: parseInt(searchParams.get("adults") || "1"),
      children: parseInt(searchParams.get("children") || "0"),
      infants: parseInt(searchParams.get("infants") || "0"),
      pets: parseInt(searchParams.get("pets") || "0"),
      bedrooms: searchParams.get("bedrooms")
        ? parseInt(searchParams.get("bedrooms")!)
        : undefined,
      bathrooms: searchParams.get("bathrooms")
        ? parseInt(searchParams.get("bathrooms")!)
        : undefined,
      propertyTypes: searchParams
        .get("propertyTypes")
        ?.split(",")
        .filter(Boolean) as PropertyType[],
      essentials: searchParams.get("essentials")?.split(",").filter(Boolean),
      checkIn: searchParams.get("checkIn") || undefined,
      checkOut: searchParams.get("checkOut") || undefined,
      sortBy:
        (searchParams.get("sortBy") as SearchFilters["sortBy"]) || "relevance",
      viewType:
        (searchParams.get("viewType") as SearchFilters["viewType"]) || "grid",
      priceType: "per_night",
      flexibleDates: false,
      instantBook: false,
      superhost: false,
    };

    // Parse pagination params
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "9");

    // Validate pagination params
    if (page < 1) {
      return NextResponse.json(
        { error: "Page must be greater than 0" },
        { status: 400 }
      );
    }

    if (limit < 1 || limit > 100) {
      return NextResponse.json(
        { error: "Limit must be between 1 and 100" },
        { status: 400 }
      );
    }

    // Filter and sort properties
    let filteredProperties = filterProperties(mockProperties, filters);
    filteredProperties = sortProperties(filteredProperties, filters.sortBy);

    // Calculate pagination
    const totalCount = filteredProperties.length;
    const totalPages = Math.ceil(totalCount / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedProperties = filteredProperties.slice(startIndex, endIndex);

    // Simulate network delay for development
    await new Promise((resolve) => setTimeout(resolve, 300));

    // Return paginated response
    return NextResponse.json({
      data: paginatedProperties,
      count: totalCount,
      hasMore: page < totalPages,
      suggestions:
        totalCount === 0
          ? ["San Francisco", "New York", "Los Angeles"]
          : undefined,
      executionTime: 300,
      searchId: `search_${Date.now()}`,
    });
  } catch (_error) {
    // Error: "Search API error:", error
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
