export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          avatar_url: string | null;
          bio: string | null;
          phone: string | null;
          is_admin: boolean;
          is_host: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name: string;
          avatar_url?: string | null;
          bio?: string | null;
          phone?: string | null;
          is_admin?: boolean;
          is_host?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string;
          avatar_url?: string | null;
          bio?: string | null;
          phone?: string | null;
          is_admin?: boolean;
          is_host?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      invite_codes: {
        Row: {
          id: string;
          code: string;
          created_by: string | null;
          used_by: string | null;
          max_uses: number;
          current_uses: number;
          expires_at: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          created_by?: string | null;
          used_by?: string | null;
          max_uses?: number;
          current_uses?: number;
          expires_at?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          created_by?: string | null;
          used_by?: string | null;
          max_uses?: number;
          current_uses?: number;
          expires_at?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
      };
      properties: {
        Row: {
          id: string;
          host_id: string;
          title: string;
          description: string;
          address: string;
          city: string;
          state: string;
          country: string;
          postal_code: string;
          latitude: number | null;
          longitude: number | null;
          price_per_night: number;
          max_guests: number;
          bedrooms: number;
          bathrooms: number;
          amenities: Json;
          images: Json;
          is_active: boolean;
          created_at: string;
          updated_at: string;
          // Enhanced search fields
          location: string | null; // PostGIS geography
          search_vector: string | null; // tsvector
          base_price: number | null;
          cleaning_fee: number | null;
          service_fee_percentage: number | null;
          minimum_stay: number | null;
          maximum_stay: number | null;
          instant_book: boolean | null;
          property_type: string | null;
          accessibility_features: string[] | null;
        };
        Insert: {
          id?: string;
          host_id: string;
          title: string;
          description: string;
          address: string;
          city: string;
          state: string;
          country: string;
          postal_code: string;
          latitude?: number | null;
          longitude?: number | null;
          price_per_night: number;
          max_guests: number;
          bedrooms: number;
          bathrooms: number;
          amenities?: Json;
          images?: Json;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          // Enhanced search fields
          location?: string | null;
          search_vector?: string | null;
          base_price?: number | null;
          cleaning_fee?: number | null;
          service_fee_percentage?: number | null;
          minimum_stay?: number | null;
          maximum_stay?: number | null;
          instant_book?: boolean | null;
          property_type?: string | null;
          accessibility_features?: string[] | null;
        };
        Update: {
          id?: string;
          host_id?: string;
          title?: string;
          description?: string;
          address?: string;
          city?: string;
          state?: string;
          country?: string;
          postal_code?: string;
          latitude?: number | null;
          longitude?: number | null;
          price_per_night?: number;
          max_guests?: number;
          bedrooms?: number;
          bathrooms?: number;
          amenities?: Json;
          images?: Json;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          // Enhanced search fields
          location?: string | null;
          search_vector?: string | null;
          base_price?: number | null;
          cleaning_fee?: number | null;
          service_fee_percentage?: number | null;
          minimum_stay?: number | null;
          maximum_stay?: number | null;
          instant_book?: boolean | null;
          property_type?: string | null;
          accessibility_features?: string[] | null;
        };
      };
      bookings: {
        Row: {
          id: string;
          property_id: string;
          guest_id: string;
          check_in: string;
          check_out: string;
          guests: number;
          total_price: number;
          status: "pending" | "confirmed" | "cancelled" | "completed";
          payment_status: "unpaid" | "paid" | "refunded";
          payment_intent_id: string | null;
          special_requests: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          guest_id: string;
          check_in: string;
          check_out: string;
          guests: number;
          total_price: number;
          status?: "pending" | "confirmed" | "cancelled" | "completed";
          payment_status?: "unpaid" | "paid" | "refunded";
          payment_intent_id?: string | null;
          special_requests?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          property_id?: string;
          guest_id?: string;
          check_in?: string;
          check_out?: string;
          guests?: number;
          total_price?: number;
          status?: "pending" | "confirmed" | "cancelled" | "completed";
          payment_status?: "unpaid" | "paid" | "refunded";
          payment_intent_id?: string | null;
          special_requests?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      reviews: {
        Row: {
          id: string;
          booking_id: string;
          property_id: string;
          reviewer_id: string;
          reviewee_id: string;
          rating: number;
          comment: string | null;
          review_type: "guest_to_host" | "host_to_guest";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          property_id: string;
          reviewer_id: string;
          reviewee_id: string;
          rating: number;
          comment?: string | null;
          review_type: "guest_to_host" | "host_to_guest";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          booking_id?: string;
          property_id?: string;
          reviewer_id?: string;
          reviewee_id?: string;
          rating?: number;
          comment?: string | null;
          review_type?: "guest_to_host" | "host_to_guest";
          created_at?: string;
          updated_at?: string;
        };
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          property_id: string | null;
          sender_id: string;
          recipient_id: string;
          content: string;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          property_id?: string | null;
          sender_id: string;
          recipient_id: string;
          content: string;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          property_id?: string | null;
          sender_id?: string;
          recipient_id?: string;
          content?: string;
          is_read?: boolean;
          created_at?: string;
        };
      };
      saved_searches: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          filters: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          filters: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          filters?: Json;
          created_at?: string;
          updated_at?: string;
        };
      };
      user_favorites: {
        Row: {
          id: string;
          user_id: string;
          property_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          property_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          property_id?: string;
          created_at?: string;
        };
      };
      property_availability: {
        Row: {
          id: string;
          property_id: string;
          date: string;
          is_available: boolean;
          price_override: number | null;
          minimum_stay: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          date: string;
          is_available?: boolean;
          price_override?: number | null;
          minimum_stay?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          property_id?: string;
          date?: string;
          is_available?: boolean;
          price_override?: number | null;
          minimum_stay?: number;
          created_at?: string;
        };
      };
      search_analytics: {
        Row: {
          id: string;
          user_id: string | null;
          search_filters: Json | null;
          results_count: number | null;
          clicked_properties: string[] | null;
          session_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          search_filters?: Json | null;
          results_count?: number | null;
          clicked_properties?: string[] | null;
          session_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          search_filters?: Json | null;
          results_count?: number | null;
          clicked_properties?: string[] | null;
          session_id?: string | null;
          created_at?: string;
        };
      };
      property_views: {
        Row: {
          id: string;
          property_id: string;
          user_id: string | null;
          session_id: string | null;
          view_duration: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          user_id?: string | null;
          session_id?: string | null;
          view_duration?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          property_id?: string;
          user_id?: string | null;
          session_id?: string | null;
          view_duration?: number | null;
          created_at?: string;
        };
      };
    };
  };
}
