import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import PropertyCard from '../property/PropertyCard';
import { Property } from '../../types';

// Mock react-native-fast-image
jest.mock('react-native-fast-image', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: React.forwardRef((props: any, ref: any) => {
      const { Image } = require('react-native');
      return React.createElement(Image, { ...props, ref });
    }),
  };
});

// Mock navigation
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: mockNavigate,
  }),
}));

const mockProperty: Property = {
  id: 'property-1',
  title: 'Beautiful Beachfront Villa',
  description: 'A stunning villa with ocean views and private beach access.',
  price_per_night: 250,
  max_guests: 8,
  bedrooms: 4,
  bathrooms: 3,
  property_type: 'villa',
  city: 'Malibu',
  state: 'CA',
  country: 'USA',
  latitude: 34.0259,
  longitude: -118.7798,
  images: [
    'https://example.com/image1.jpg',
    'https://example.com/image2.jpg',
  ],
  amenities: ['WiFi', 'Pool', 'Beach Access', 'Kitchen', 'Parking'],
  average_rating: 4.8,
  review_count: 127,
  instant_book: true,
  host_id: 'host-1',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

describe('PropertyCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Basic Rendering', () => {
    it('should render property information correctly', () => {
      const { getByText } = render(
        <PropertyCard property={mockProperty} />
      );

      expect(getByText('Beautiful Beachfront Villa')).toBeTruthy();
      expect(getByText('Malibu, CA')).toBeTruthy();
      expect(getByText('$250')).toBeTruthy();
      expect(getByText('/night')).toBeTruthy();
      expect(getByText('4 bed • 3 bath • 8 guests')).toBeTruthy();
      expect(getByText('4.8')).toBeTruthy();
      expect(getByText('(127 reviews)')).toBeTruthy();
    });

    it('should render property image', () => {
      const { getByTestId } = render(
        <PropertyCard property={mockProperty} />
      );

      const image = getByTestId('property-image');
      expect(image.props.source.uri).toBe('https://example.com/image1.jpg');
    });

    it('should show instant book badge when available', () => {
      const { getByText } = render(
        <PropertyCard property={mockProperty} />
      );

      expect(getByText('Instant Book')).toBeTruthy();
    });

    it('should not show instant book badge when not available', () => {
      const propertyWithoutInstantBook = {
        ...mockProperty,
        instant_book: false,
      };

      const { queryByText } = render(
        <PropertyCard property={propertyWithoutInstantBook} />
      );

      expect(queryByText('Instant Book')).toBeFalsy();
    });
  });

  describe('Property Types', () => {
    it('should display different property types correctly', () => {
      const apartmentProperty = {
        ...mockProperty,
        property_type: 'apartment' as const,
        title: 'Modern Downtown Apartment',
      };

      const { getByText } = render(
        <PropertyCard property={apartmentProperty} />
      );

      expect(getByText('Modern Downtown Apartment')).toBeTruthy();
    });

    it('should handle house property type', () => {
      const houseProperty = {
        ...mockProperty,
        property_type: 'house' as const,
        title: 'Cozy Family House',
      };

      const { getByText } = render(
        <PropertyCard property={houseProperty} />
      );

      expect(getByText('Cozy Family House')).toBeTruthy();
    });
  });

  describe('Ratings and Reviews', () => {
    it('should display rating with star icon', () => {
      const { getByText, getByTestId } = render(
        <PropertyCard property={mockProperty} />
      );

      expect(getByText('4.8')).toBeTruthy();
      expect(getByTestId('star-icon')).toBeTruthy();
    });

    it('should handle properties with no reviews', () => {
      const propertyWithoutReviews = {
        ...mockProperty,
        average_rating: null,
        review_count: 0,
      };

      const { getByText, queryByText } = render(
        <PropertyCard property={propertyWithoutReviews} />
      );

      expect(queryByText('4.8')).toBeFalsy();
      expect(getByText('No reviews yet')).toBeTruthy();
    });

    it('should handle single review correctly', () => {
      const propertyWithOneReview = {
        ...mockProperty,
        average_rating: 5.0,
        review_count: 1,
      };

      const { getByText } = render(
        <PropertyCard property={propertyWithOneReview} />
      );

      expect(getByText('5.0')).toBeTruthy();
      expect(getByText('(1 review)')).toBeTruthy();
    });
  });

  describe('Pricing Display', () => {
    it('should format price correctly for whole numbers', () => {
      const propertyWithWholePrice = {
        ...mockProperty,
        price_per_night: 100,
      };

      const { getByText } = render(
        <PropertyCard property={propertyWithWholePrice} />
      );

      expect(getByText('$100')).toBeTruthy();
    });

    it('should format price correctly for decimal numbers', () => {
      const propertyWithDecimalPrice = {
        ...mockProperty,
        price_per_night: 99.99,
      };

      const { getByText } = render(
        <PropertyCard property={propertyWithDecimalPrice} />
      );

      expect(getByText('$100')).toBeTruthy(); // Should round to nearest dollar
    });

    it('should handle high prices correctly', () => {
      const expensiveProperty = {
        ...mockProperty,
        price_per_night: 1500,
      };

      const { getByText } = render(
        <PropertyCard property={expensiveProperty} />
      );

      expect(getByText('$1,500')).toBeTruthy();
    });
  });

  describe('Guest and Room Information', () => {
    it('should display room and guest info correctly', () => {
      const { getByText } = render(
        <PropertyCard property={mockProperty} />
      );

      expect(getByText('4 bed • 3 bath • 8 guests')).toBeTruthy();
    });

    it('should handle singular forms correctly', () => {
      const smallProperty = {
        ...mockProperty,
        bedrooms: 1,
        bathrooms: 1,
        max_guests: 1,
      };

      const { getByText } = render(
        <PropertyCard property={smallProperty} />
      );

      expect(getByText('1 bed • 1 bath • 1 guest')).toBeTruthy();
    });

    it('should handle studio apartments (0 bedrooms)', () => {
      const studioProperty = {
        ...mockProperty,
        bedrooms: 0,
        bathrooms: 1,
        max_guests: 2,
      };

      const { getByText } = render(
        <PropertyCard property={studioProperty} />
      );

      expect(getByText('Studio • 1 bath • 2 guests')).toBeTruthy();
    });
  });

  describe('Image Handling', () => {
    it('should use first image as primary image', () => {
      const { getByTestId } = render(
        <PropertyCard property={mockProperty} />
      );

      const image = getByTestId('property-image');
      expect(image.props.source.uri).toBe('https://example.com/image1.jpg');
    });

    it('should handle properties with no images', () => {
      const propertyWithoutImages = {
        ...mockProperty,
        images: [],
      };

      const { getByTestId } = render(
        <PropertyCard property={propertyWithoutImages} />
      );

      const image = getByTestId('property-image');
      expect(image.props.source).toEqual(
        expect.objectContaining({
          uri: expect.stringContaining('placeholder'),
        })
      );
    });

    it('should handle image loading errors gracefully', () => {
      const { getByTestId } = render(
        <PropertyCard property={mockProperty} />
      );

      const image = getByTestId('property-image');
      
      // Simulate image load error
      fireEvent(image, 'onError');

      // Should not crash and should show placeholder
      expect(image).toBeTruthy();
    });
  });

  describe('Navigation', () => {
    it('should navigate to property details when pressed', () => {
      const { getByTestId } = render(
        <PropertyCard property={mockProperty} />
      );

      const card = getByTestId('property-card');
      fireEvent.press(card);

      expect(mockNavigate).toHaveBeenCalledWith('PropertyDetails', {
        propertyId: 'property-1',
      });
    });

    it('should pass correct property ID for navigation', () => {
      const customProperty = {
        ...mockProperty,
        id: 'custom-property-123',
      };

      const { getByTestId } = render(
        <PropertyCard property={customProperty} />
      );

      const card = getByTestId('property-card');
      fireEvent.press(card);

      expect(mockNavigate).toHaveBeenCalledWith('PropertyDetails', {
        propertyId: 'custom-property-123',
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper accessibility labels', () => {
      const { getByLabelText } = render(
        <PropertyCard property={mockProperty} />
      );

      expect(
        getByLabelText(
          'Property: Beautiful Beachfront Villa in Malibu, CA. $250 per night. 4 bedrooms, 3 bathrooms, sleeps 8. Rated 4.8 stars with 127 reviews.'
        )
      ).toBeTruthy();
    });

    it('should be accessible for screen readers', () => {
      const { getByTestId } = render(
        <PropertyCard property={mockProperty} />
      );

      const card = getByTestId('property-card');
      expect(card.props.accessible).toBe(true);
      expect(card.props.accessibilityRole).toBe('button');
    });

    it('should have proper accessibility hint', () => {
      const { getByTestId } = render(
        <PropertyCard property={mockProperty} />
      );

      const card = getByTestId('property-card');
      expect(card.props.accessibilityHint).toBe(
        'Tap to view property details'
      );
    });
  });

  describe('Favorite Button', () => {
    it('should render favorite button when onFavoritePress is provided', () => {
      const mockOnFavoritePress = jest.fn();

      const { getByTestId } = render(
        <PropertyCard 
          property={mockProperty} 
          onFavoritePress={mockOnFavoritePress}
        />
      );

      expect(getByTestId('favorite-button')).toBeTruthy();
    });

    it('should call onFavoritePress when favorite button is pressed', () => {
      const mockOnFavoritePress = jest.fn();

      const { getByTestId } = render(
        <PropertyCard 
          property={mockProperty} 
          onFavoritePress={mockOnFavoritePress}
        />
      );

      const favoriteButton = getByTestId('favorite-button');
      fireEvent.press(favoriteButton);

      expect(mockOnFavoritePress).toHaveBeenCalledWith('property-1');
    });

    it('should not render favorite button when onFavoritePress is not provided', () => {
      const { queryByTestId } = render(
        <PropertyCard property={mockProperty} />
      );

      expect(queryByTestId('favorite-button')).toBeFalsy();
    });

    it('should show filled heart when property is favorited', () => {
      const mockOnFavoritePress = jest.fn();

      const { getByTestId } = render(
        <PropertyCard 
          property={mockProperty} 
          onFavoritePress={mockOnFavoritePress}
          isFavorite={true}
        />
      );

      const favoriteIcon = getByTestId('favorite-icon');
      expect(favoriteIcon.props.name).toBe('heart');
    });

    it('should show outline heart when property is not favorited', () => {
      const mockOnFavoritePress = jest.fn();

      const { getByTestId } = render(
        <PropertyCard 
          property={mockProperty} 
          onFavoritePress={mockOnFavoritePress}
          isFavorite={false}
        />
      );

      const favoriteIcon = getByTestId('favorite-icon');
      expect(favoriteIcon.props.name).toBe('heart-outline');
    });
  });

  describe('Loading State', () => {
    it('should show loading placeholder when isLoading is true', () => {
      const { getByTestId, queryByText } = render(
        <PropertyCard property={mockProperty} isLoading={true} />
      );

      expect(getByTestId('property-card-skeleton')).toBeTruthy();
      expect(queryByText('Beautiful Beachfront Villa')).toBeFalsy();
    });

    it('should show normal content when isLoading is false', () => {
      const { queryByTestId, getByText } = render(
        <PropertyCard property={mockProperty} isLoading={false} />
      );

      expect(queryByTestId('property-card-skeleton')).toBeFalsy();
      expect(getByText('Beautiful Beachfront Villa')).toBeTruthy();
    });
  });

  describe('Edge Cases', () => {
    it('should handle very long property titles', () => {
      const propertyWithLongTitle = {
        ...mockProperty,
        title: 'This is an extremely long property title that should be truncated or handled gracefully in the UI to prevent layout issues',
      };

      const { getByText } = render(
        <PropertyCard property={propertyWithLongTitle} />
      );

      // Should render without crashing
      expect(getByText(propertyWithLongTitle.title)).toBeTruthy();
    });

    it('should handle properties with zero price', () => {
      const freeProperty = {
        ...mockProperty,
        price_per_night: 0,
      };

      const { getByText } = render(
        <PropertyCard property={freeProperty} />
      );

      expect(getByText('$0')).toBeTruthy();
    });

    it('should handle missing location information', () => {
      const propertyWithoutLocation = {
        ...mockProperty,
        city: '',
        state: '',
      };

      const { queryByText } = render(
        <PropertyCard property={propertyWithoutLocation} />
      );

      // Should handle gracefully without showing empty location
      expect(queryByText(', ')).toBeFalsy();
    });
  });
});