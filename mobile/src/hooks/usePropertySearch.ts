import { useQuery } from "@tanstack/react-query";
import { SearchFilters, Property } from "../types";

interface PaginatedSearchResponse {
  data: Property[];
  count: number;
  pagination: {
    currentPage: number;
    totalPages: number;
    pageSize: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

interface SearchPropertiesParams {
  filters: SearchFilters;
  page?: number;
  limit?: number;
}

// Mock API function for property search
const searchProperties = async (
  params: SearchPropertiesParams
): Promise<PaginatedSearchResponse> => {
  const { filters, page = 1, limit = 20 } = params;

  // Simulate API delay
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // Mock data - in a real app, this would be an API call
  const mockProperties: Property[] = Array.from(
    { length: limit },
    (_, index) => ({
      id: `property-${page}-${index}`,
      title: `Beautiful ${filters.location || "Property"} ${index + 1}`,
      description: `A wonderful place to stay in ${filters.location || "this location"}`,
      price_per_night: Math.floor(Math.random() * 300) + 50,
      max_guests: Math.floor(Math.random() * 8) + 1,
      bedrooms: Math.floor(Math.random() * 4) + 1,
      bathrooms: Math.floor(Math.random() * 3) + 1,
      property_type: ["apartment", "house", "condo", "villa"][
        Math.floor(Math.random() * 4)
      ],
      city: filters.location || "City",
      state: "State",
      country: "Country",
      latitude: 37.7749 + (Math.random() - 0.5) * 0.1,
      longitude: -122.4194 + (Math.random() - 0.5) * 0.1,
      images: [
        "https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=400",
        "https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?auto=compress&cs=tinysrgb&w=400",
      ],
      amenities: ["WiFi", "Kitchen", "Parking", "Pool"].slice(
        0,
        Math.floor(Math.random() * 4) + 1
      ),
      average_rating: Math.random() * 2 + 3, // 3-5 rating
      review_count: Math.floor(Math.random() * 100) + 1,
      instant_book: Math.random() > 0.5,
      host_id: `host-${index}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
  );

  // Apply basic filtering
  let filteredProperties = mockProperties;

  if (filters.minPrice) {
    filteredProperties = filteredProperties.filter(
      (p) => p.price_per_night >= filters.minPrice!
    );
  }

  if (filters.maxPrice) {
    filteredProperties = filteredProperties.filter(
      (p) => p.price_per_night <= filters.maxPrice!
    );
  }

  if (filters.bedrooms) {
    filteredProperties = filteredProperties.filter(
      (p) => p.bedrooms >= filters.bedrooms!
    );
  }

  if (filters.bathrooms) {
    filteredProperties = filteredProperties.filter(
      (p) => p.bathrooms >= filters.bathrooms!
    );
  }

  if (filters.guests) {
    filteredProperties = filteredProperties.filter(
      (p) => p.max_guests >= filters.guests!
    );
  }

  if (filters.propertyTypes && filters.propertyTypes.length > 0) {
    filteredProperties = filteredProperties.filter((p) =>
      filters.propertyTypes!.includes(p.property_type)
    );
  }

  if (filters.instantBook) {
    filteredProperties = filteredProperties.filter((p) => p.instant_book);
  }

  // Sort results
  switch (filters.sortBy) {
    case "price_low":
      filteredProperties.sort((a, b) => a.price_per_night - b.price_per_night);
      break;
    case "price_high":
      filteredProperties.sort((a, b) => b.price_per_night - a.price_per_night);
      break;
    case "rating":
      filteredProperties.sort(
        (a, b) => (b.average_rating || 0) - (a.average_rating || 0)
      );
      break;
    default:
      // Keep default order for relevance
      break;
  }

  const totalCount = filteredProperties.length;
  const totalPages = Math.ceil(totalCount / limit);

  return {
    data: filteredProperties,
    count: totalCount,
    pagination: {
      currentPage: page,
      totalPages,
      pageSize: limit,
      totalCount,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
};

export const usePropertySearch = (
  filters: SearchFilters,
  page: number = 1,
  limit: number = 20
) => {
  return useQuery({
    queryKey: ["properties", "search", filters, page, limit],
    queryFn: () => searchProperties({ filters, page, limit }),
    enabled: true,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 2,
  });
};
