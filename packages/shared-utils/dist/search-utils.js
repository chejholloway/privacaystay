"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSearchQuery = createSearchQuery;
exports.parseSearchQuery = parseSearchQuery;
exports.filterProperties = filterProperties;
exports.sortProperties = sortProperties;
exports.generateSearchSuggestions = generateSearchSuggestions;
/**
 * Create search query string from filters
 */
function createSearchQuery(filters) {
    const params = new URLSearchParams();
    if (filters.location)
        params.set('location', filters.location);
    if (filters.checkIn)
        params.set('checkIn', filters.checkIn);
    if (filters.checkOut)
        params.set('checkOut', filters.checkOut);
    if (filters.guests)
        params.set('guests', filters.guests.toString());
    if (filters.minPrice)
        params.set('minPrice', filters.minPrice.toString());
    if (filters.maxPrice)
        params.set('maxPrice', filters.maxPrice.toString());
    if (filters.bedrooms)
        params.set('bedrooms', filters.bedrooms.toString());
    if (filters.bathrooms)
        params.set('bathrooms', filters.bathrooms.toString());
    if (filters.propertyTypes?.length) {
        params.set('propertyTypes', filters.propertyTypes.join(','));
    }
    if (filters.instantBook)
        params.set('instantBook', 'true');
    if (filters.sortBy)
        params.set('sortBy', filters.sortBy);
    return params.toString();
}
/**
 * Parse search query string to filters
 */
function parseSearchQuery(queryString) {
    const params = new URLSearchParams(queryString);
    const filters = {};
    const location = params.get('location');
    if (location)
        filters.location = location;
    const checkIn = params.get('checkIn');
    if (checkIn)
        filters.checkIn = checkIn;
    const checkOut = params.get('checkOut');
    if (checkOut)
        filters.checkOut = checkOut;
    const guests = params.get('guests');
    if (guests)
        filters.guests = parseInt(guests, 10);
    const minPrice = params.get('minPrice');
    if (minPrice)
        filters.minPrice = parseFloat(minPrice);
    const maxPrice = params.get('maxPrice');
    if (maxPrice)
        filters.maxPrice = parseFloat(maxPrice);
    const bedrooms = params.get('bedrooms');
    if (bedrooms)
        filters.bedrooms = parseInt(bedrooms, 10);
    const bathrooms = params.get('bathrooms');
    if (bathrooms)
        filters.bathrooms = parseInt(bathrooms, 10);
    const propertyTypes = params.get('propertyTypes');
    if (propertyTypes) {
        filters.propertyTypes = propertyTypes.split(',');
    }
    const instantBook = params.get('instantBook');
    if (instantBook === 'true')
        filters.instantBook = true;
    const sortBy = params.get('sortBy');
    if (sortBy) {
        filters.sortBy = sortBy;
    }
    return filters;
}
/**
 * Filter properties based on search criteria (client-side filtering)
 */
function filterProperties(properties, filters) {
    return properties.filter(property => {
        // Price filter
        if (filters.minPrice && property.price_per_night < filters.minPrice) {
            return false;
        }
        if (filters.maxPrice && property.price_per_night > filters.maxPrice) {
            return false;
        }
        // Guest capacity filter
        if (filters.guests && property.max_guests < filters.guests) {
            return false;
        }
        // Bedrooms filter
        if (filters.bedrooms && property.bedrooms < filters.bedrooms) {
            return false;
        }
        // Bathrooms filter
        if (filters.bathrooms && property.bathrooms < filters.bathrooms) {
            return false;
        }
        // Property type filter
        if (filters.propertyTypes?.length && property.property_type) {
            if (!filters.propertyTypes.includes(property.property_type)) {
                return false;
            }
        }
        // Instant book filter
        if (filters.instantBook && !property.instant_book) {
            return false;
        }
        // Amenities filter
        if (filters.essentials?.length) {
            const hasAllEssentials = filters.essentials.every(amenity => property.amenities.includes(amenity));
            if (!hasAllEssentials)
                return false;
        }
        return true;
    });
}
/**
 * Sort properties based on sort criteria
 */
function sortProperties(properties, sortBy) {
    const sorted = [...properties];
    switch (sortBy) {
        case 'price_low':
            return sorted.sort((a, b) => a.price_per_night - b.price_per_night);
        case 'price_high':
            return sorted.sort((a, b) => b.price_per_night - a.price_per_night);
        case 'rating':
            return sorted.sort((a, b) => {
                const ratingA = a.average_rating || 0;
                const ratingB = b.average_rating || 0;
                return ratingB - ratingA;
            });
        case 'newest':
            return sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        case 'distance':
            // This would require location data to be calculated
            return sorted;
        case 'relevance':
        default:
            return sorted;
    }
}
/**
 * Generate search suggestions based on input
 */
function generateSearchSuggestions(input, recentSearches = []) {
    const suggestions = [];
    // Add recent searches that match
    const matchingRecent = recentSearches.filter(search => search.toLowerCase().includes(input.toLowerCase()));
    suggestions.push(...matchingRecent);
    // Add common location suggestions (this would typically come from an API)
    const commonLocations = [
        'New York, NY',
        'Los Angeles, CA',
        'Chicago, IL',
        'Miami, FL',
        'San Francisco, CA',
        'Las Vegas, NV',
        'Orlando, FL',
        'Seattle, WA'
    ];
    const matchingLocations = commonLocations.filter(location => location.toLowerCase().includes(input.toLowerCase()));
    suggestions.push(...matchingLocations);
    // Remove duplicates and limit results
    return [...new Set(suggestions)].slice(0, 8);
}
