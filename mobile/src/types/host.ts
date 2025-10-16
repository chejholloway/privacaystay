// Host-specific types for dashboard and property management

export interface HostDashboardMetrics {
  totalRevenue: number;
  monthlyRevenue: number;
  totalBookings: number;
  upcomingBookings: number;
  activeListings: number;
  averageRating: number;
  responseRate: number;
  occupancyRate: number;
}

export interface BookingRequest {
  id: string;
  propertyId: string;
  guestId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalPrice: number;
  status: "pending" | "accepted" | "declined" | "expired";
  message?: string;
  createdAt: string;
  property?: {
    id: string;
    title: string;
    images: string[];
  };
  guest?: {
    id: string;
    firstName: string;
    lastName: string;
    avatar?: string;
    verified: boolean;
  };
}

export interface RecentActivity {
  id: string;
  type: "booking" | "review" | "message" | "payment" | "cancellation";
  title: string;
  description: string;
  timestamp: string;
  propertyId?: string;
  bookingId?: string;
  read: boolean;
}

export interface PendingAction {
  id: string;
  type:
    | "booking_request"
    | "review_response"
    | "calendar_update"
    | "message_reply";
  title: string;
  description: string;
  priority: "high" | "medium" | "low";
  dueDate?: string;
  actionUrl: string;
}

export interface HostProperty {
  id: string;
  title: string;
  description: string;
  price_per_night: number;
  max_guests: number;
  bedrooms: number;
  bathrooms: number;
  property_type: string;
  city: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  images: string[];
  amenities: string[];
  status: "active" | "inactive" | "draft";
  instant_book: boolean;
  average_rating?: number;
  review_count: number;
  created_at: string;
  updated_at: string;
}

export interface PropertyAvailability {
  propertyId: string;
  date: string;
  available: boolean;
  price?: number;
  minStay?: number;
}

export interface ResponseTemplate {
  id: string;
  title: string;
  content: string;
  category:
    | "booking_acceptance"
    | "booking_decline"
    | "inquiry"
    | "check_in"
    | "custom";
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  propertyId: string;
  type: "booking" | "blocked" | "maintenance";
  startDate: string;
  endDate: string;
  title: string;
  bookingId?: string;
}
