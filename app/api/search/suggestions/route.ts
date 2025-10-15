import { NextRequest, NextResponse } from 'next/server';

// Mock suggestions data
const mockSuggestions = [
  'San Francisco, CA',
  'New York, NY',
  'Los Angeles, CA',
  'Miami, FL',
  'Austin, TX',
  'Seattle, WA',
  'Boston, MA',
  'Aspen, CO',
  'Napa, CA',
  'Lake Tahoe, CA',
  'Malibu, CA',
  'Scottsdale, AZ',
  'Nashville, TN',
  'Downtown',
  'Beach House',
  'Mountain Cabin',
  'City Loft',
  'Garden Cottage',
  'Family Home',
  'Historic',
  'Waterfront',
  'Desert Villa',
  'Lakeside',
  'Urban Studio',
  'Farmhouse'
];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q')?.toLowerCase() || '';

    if (query.length < 2) {
      return NextResponse.json({ suggestions: [] });
    }

    // Filter suggestions based on query
    const filteredSuggestions = mockSuggestions
      .filter(suggestion => 
        suggestion.toLowerCase().includes(query)
      )
      .slice(0, 8); // Limit to 8 suggestions

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 100));

    return NextResponse.json({
      suggestions: filteredSuggestions,
      query
    });

  } catch (error) {
    console.error('Suggestions API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}