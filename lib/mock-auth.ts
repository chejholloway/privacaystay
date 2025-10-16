// Mock authentication for development when Supabase is having issues
export const mockUsers = {
  "admin@privatestays.com": {
    id: "550e8400-e29b-41d4-a716-446655440000",
    email: "admin@privatestays.com",
    password: "demo123",
    profile: {
      full_name: "Admin User",
      is_admin: true,
      is_host: true,
      bio: "System Administrator",
    },
  },
  "host@privatestays.com": {
    id: "550e8400-e29b-41d4-a716-446655440001",
    email: "host@privatestays.com",
    password: "demo123",
    profile: {
      full_name: "Demo Host",
      is_admin: false,
      is_host: true,
      bio: "Property Host",
    },
  },
  "guest@privatestays.com": {
    id: "550e8400-e29b-41d4-a716-446655440002",
    email: "guest@privatestays.com",
    password: "demo123",
    profile: {
      full_name: "Demo Guest",
      is_admin: false,
      is_host: false,
      bio: "Guest User",
    },
  },
};

export const mockInviteCodes = [
  "ADMIN2024",
  "HOST2024",
  "DEMO2024",
  "UNLIMITED",
];

// Generate realistic property data
function generateProperties() {
  const properties = [];
  const hosts = [
    {
      id: "550e8400-e29b-41d4-a716-446655440000",
      name: "Admin User",
      email: "admin@privatestays.com",
    },
    {
      id: "550e8400-e29b-41d4-a716-446655440001",
      name: "Demo Host",
      email: "host@privatestays.com",
    },
    {
      id: "550e8400-e29b-41d4-a716-446655440003",
      name: "Sarah Johnson",
      email: "sarah@privatestays.com",
    },
    {
      id: "550e8400-e29b-41d4-a716-446655440004",
      name: "Michael Chen",
      email: "michael@privatestays.com",
    },
    {
      id: "550e8400-e29b-41d4-a716-446655440005",
      name: "Emma Rodriguez",
      email: "emma@privatestays.com",
    },
  ];

  const locations = [
    {
      city: "Malibu",
      state: "California",
      lat: 34.0259,
      lng: -118.7798,
      zip: "90265",
    },
    {
      city: "Aspen",
      state: "Colorado",
      lat: 39.1911,
      lng: -106.8175,
      zip: "81611",
    },
    {
      city: "New York",
      state: "New York",
      lat: 40.7589,
      lng: -73.9851,
      zip: "10001",
    },
    {
      city: "Miami",
      state: "Florida",
      lat: 25.7617,
      lng: -80.1918,
      zip: "33101",
    },
    {
      city: "San Francisco",
      state: "California",
      lat: 37.7749,
      lng: -122.4194,
      zip: "94102",
    },
    {
      city: "Austin",
      state: "Texas",
      lat: 30.2672,
      lng: -97.7431,
      zip: "73301",
    },
    {
      city: "Seattle",
      state: "Washington",
      lat: 47.6062,
      lng: -122.3321,
      zip: "98101",
    },
    {
      city: "Charleston",
      state: "South Carolina",
      lat: 32.7765,
      lng: -79.9311,
      zip: "29401",
    },
    {
      city: "Napa",
      state: "California",
      lat: 38.2975,
      lng: -122.2869,
      zip: "94558",
    },
    {
      city: "Park City",
      state: "Utah",
      lat: 40.6461,
      lng: -111.498,
      zip: "84060",
    },
    {
      city: "Martha's Vineyard",
      state: "Massachusetts",
      lat: 41.3888,
      lng: -70.6173,
      zip: "02539",
    },
    {
      city: "Jackson",
      state: "Wyoming",
      lat: 43.4799,
      lng: -110.7624,
      zip: "83001",
    },
    {
      city: "Big Sur",
      state: "California",
      lat: 36.2704,
      lng: -121.8081,
      zip: "93920",
    },
    {
      city: "Scottsdale",
      state: "Arizona",
      lat: 33.4942,
      lng: -111.9261,
      zip: "85251",
    },
    {
      city: "Nashville",
      state: "Tennessee",
      lat: 36.1627,
      lng: -86.7816,
      zip: "37201",
    },
  ];

  const propertyTypes = [
    {
      type: "Beach House",
      amenities: [
        "WiFi",
        "Pool",
        "Hot Tub",
        "Ocean View",
        "Parking",
        "Beach Access",
      ],
    },
    {
      type: "Mountain Cabin",
      amenities: [
        "WiFi",
        "Fireplace",
        "Mountain View",
        "Hiking Trails",
        "Parking",
        "Hot Tub",
      ],
    },
    {
      type: "City Penthouse",
      amenities: [
        "WiFi",
        "City View",
        "Gym",
        "Concierge",
        "Rooftop Access",
        "Parking",
      ],
    },
    {
      type: "Villa",
      amenities: ["WiFi", "Pool", "Garden", "Parking", "Kitchen", "Patio"],
    },
    {
      type: "Loft",
      amenities: ["WiFi", "Modern Design", "Kitchen", "Parking", "City View"],
    },
    {
      type: "Cottage",
      amenities: ["WiFi", "Garden", "Fireplace", "Parking", "Kitchen", "Patio"],
    },
    {
      type: "Townhouse",
      amenities: ["WiFi", "Parking", "Kitchen", "Patio", "Multiple Floors"],
    },
    {
      type: "Condo",
      amenities: ["WiFi", "Gym", "Pool", "Parking", "Kitchen", "Balcony"],
    },
  ];

  const images = [
    "https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=800",
    "https://images.pexels.com/photos/338504/pexels-photo-338504.jpeg?auto=compress&cs=tinysrgb&w=800",
    "https://images.pexels.com/photos/1457842/pexels-photo-1457842.jpeg?auto=compress&cs=tinysrgb&w=800",
    "https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?auto=compress&cs=tinysrgb&w=800",
    "https://images.pexels.com/photos/2102587/pexels-photo-2102587.jpeg?auto=compress&cs=tinysrgb&w=800",
    "https://images.pexels.com/photos/2581922/pexels-photo-2581922.jpeg?auto=compress&cs=tinysrgb&w=800",
    "https://images.pexels.com/photos/1643383/pexels-photo-1643383.jpeg?auto=compress&cs=tinysrgb&w=800",
    "https://images.pexels.com/photos/2029667/pexels-photo-2029667.jpeg?auto=compress&cs=tinysrgb&w=800",
    "https://images.pexels.com/photos/1438832/pexels-photo-1438832.jpeg?auto=compress&cs=tinysrgb&w=800",
    "https://images.pexels.com/photos/2079246/pexels-photo-2079246.jpeg?auto=compress&cs=tinysrgb&w=800",
  ];

  const descriptions = [
    "A stunning retreat perfect for relaxation and creating unforgettable memories.",
    "Beautifully designed space with modern amenities and breathtaking views.",
    "Luxurious accommodation featuring premium finishes and exceptional comfort.",
    "Charming property offering the perfect blend of comfort and style.",
    "Elegant space with thoughtful details and world-class amenities.",
    "Spectacular location with unparalleled views and premium features.",
    "Sophisticated retreat designed for the discerning traveler.",
    "Exceptional property combining luxury with authentic local character.",
    "Premium accommodation with stunning architecture and modern conveniences.",
    "Unique space offering an extraordinary experience in a prime location.",
  ];

  // Generate 60 properties
  for (let i = 0; i < 60; i++) {
    const location = locations[i % locations.length];
    const propertyType = propertyTypes[i % propertyTypes.length];
    const host = hosts[i % hosts.length];
    const basePrice = 80 + Math.floor(Math.random() * 920); // $80-$1000
    const bedrooms = 1 + Math.floor(Math.random() * 5); // 1-5 bedrooms
    const bathrooms =
      Math.ceil(bedrooms * 0.75) + (Math.random() > 0.5 ? 0.5 : 0); // Realistic bathroom count
    const maxGuests = bedrooms * 2 + Math.floor(Math.random() * 2); // Realistic guest count

    properties.push({
      id: `550e8400-e29b-41d4-a716-44665544${String(i + 100).padStart(4, "0")}`,
      host_id: host.id,
      title: `${propertyType.type} in ${location.city}`,
      description: `${descriptions[i % descriptions.length]} Located in the heart of ${location.city}, this ${propertyType.type.toLowerCase()} offers ${bedrooms} bedrooms and ${bathrooms} bathrooms with space for up to ${maxGuests} guests.`,
      address: `${100 + i} ${["Main St", "Oak Ave", "Pine Rd", "Cedar Ln", "Maple Dr"][i % 5]}`,
      city: location.city,
      state: location.state,
      country: "USA",
      postal_code: location.zip,
      latitude: location.lat + (Math.random() - 0.5) * 0.1,
      longitude: location.lng + (Math.random() - 0.5) * 0.1,
      price_per_night: basePrice,
      max_guests: maxGuests,
      bedrooms: bedrooms,
      bathrooms: bathrooms,
      amenities: propertyType.amenities,
      images: [images[i % images.length]],
      is_active: true,
      created_at: new Date(
        Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000
      ).toISOString(),
      updated_at: new Date().toISOString(),
      host: {
        id: host.id,
        full_name: host.name,
        email: host.email,
        avatar_url: null,
      },
      average_rating: 3.5 + Math.random() * 1.5, // 3.5-5.0 rating
      review_count: Math.floor(Math.random() * 50) + 1, // 1-50 reviews
    });
  }

  return properties;
}

export const mockProperties = generateProperties();
