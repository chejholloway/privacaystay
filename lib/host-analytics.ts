// Host analytics and dashboard service

import { supabase } from "@/lib/supabase";
import {
  format,
  subDays,
  subMonths,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  differenceInDays,
} from "date-fns";

export interface BookingStats {
  totalBookings: number;
  confirmedBookings: number;
  pendingBookings: number;
  cancelledBookings: number;
  completedBookings: number;
  totalRevenue: number;
  averageBookingValue: number;
  occupancyRate: number;
  averageStayLength: number;
}

export interface RevenueData {
  date: string;
  revenue: number;
  bookings: number;
  averageRate: number;
}

export interface PropertyPerformance {
  propertyId: string;
  propertyTitle: string;
  totalBookings: number;
  totalRevenue: number;
  occupancyRate: number;
  averageRating: number;
  reviewCount: number;
  favoriteCount: number;
  viewCount: number;
  conversionRate: number;
}

export interface GuestAnalytics {
  totalGuests: number;
  repeatGuests: number;
  averageGroupSize: number;
  guestsByCountry: { country: string; count: number }[];
  guestsByAge: { ageRange: string; count: number }[];
  bookingLeadTime: number; // average days between booking and check-in
}

export interface MarketInsights {
  averageMarketRate: number;
  competitorCount: number;
  marketOccupancy: number;
  seasonalTrends: { month: string; demandScore: number }[];
  pricingRecommendations: string[];
}

export interface AnalyticsPeriod {
  startDate: Date;
  endDate: Date;
  label: string;
}

export const ANALYTICS_PERIODS: AnalyticsPeriod[] = [
  {
    startDate: subDays(new Date(), 7),
    endDate: new Date(),
    label: "Last 7 days",
  },
  {
    startDate: subDays(new Date(), 30),
    endDate: new Date(),
    label: "Last 30 days",
  },
  {
    startDate: subDays(new Date(), 90),
    endDate: new Date(),
    label: "Last 3 months",
  },
  {
    startDate: startOfMonth(subMonths(new Date(), 11)),
    endDate: endOfMonth(new Date()),
    label: "Last 12 months",
  },
];

export class HostAnalyticsService {
  /**
   * Get booking statistics for a host
   */
  static async getBookingStats(
    hostId: string,
    startDate: Date,
    endDate: Date,
    propertyId?: string
  ): Promise<BookingStats> {
    try {
      let query = supabase
        .from("bookings")
        .select(
          `
          *,
          property:properties!bookings_property_id_fkey(
            id,
            title,
            host_id
          )
        `
        )
        .gte("created_at", format(startDate, "yyyy-MM-dd"))
        .lte("created_at", format(endDate, "yyyy-MM-dd"));

      if (propertyId) {
        query = query.eq("property_id", propertyId);
      } else {
        // Filter by host's properties
        const { data: hostProperties } = await supabase
          .from("properties")
          .select("id")
          .eq("host_id", hostId);

        if (hostProperties && hostProperties.length > 0) {
          const propertyIds = hostProperties.map((p) => p.id);
          query = query.in("property_id", propertyIds);
        }
      }

      const { data: bookings, error } = await query;

      if (error) {
        throw error;
      }

      const allBookings = bookings || [];
      const confirmedBookings = allBookings.filter(
        (b) => b.status === "confirmed"
      );
      const pendingBookings = allBookings.filter((b) => b.status === "pending");
      const cancelledBookings = allBookings.filter(
        (b) => b.status === "cancelled"
      );
      const completedBookings = allBookings.filter(
        (b) => b.status === "completed"
      );

      const totalRevenue = confirmedBookings.reduce(
        (sum, booking) => sum + booking.total_price,
        0
      );
      const averageBookingValue =
        confirmedBookings.length > 0
          ? totalRevenue / confirmedBookings.length
          : 0;

      // Calculate occupancy rate
      const totalDays = differenceInDays(endDate, startDate);
      const bookedDays = confirmedBookings.reduce((sum, booking) => {
        return (
          sum +
          differenceInDays(
            new Date(booking.check_out),
            new Date(booking.check_in)
          )
        );
      }, 0);
      const occupancyRate = totalDays > 0 ? (bookedDays / totalDays) * 100 : 0;

      // Calculate average stay length
      const averageStayLength =
        confirmedBookings.length > 0
          ? confirmedBookings.reduce((sum, booking) => {
              return (
                sum +
                differenceInDays(
                  new Date(booking.check_out),
                  new Date(booking.check_in)
                )
              );
            }, 0) / confirmedBookings.length
          : 0;

      return {
        totalBookings: allBookings.length,
        confirmedBookings: confirmedBookings.length,
        pendingBookings: pendingBookings.length,
        cancelledBookings: cancelledBookings.length,
        completedBookings: completedBookings.length,
        totalRevenue,
        averageBookingValue,
        occupancyRate: Math.round(occupancyRate * 100) / 100,
        averageStayLength: Math.round(averageStayLength * 100) / 100,
      };
    } catch (error) {
      console.error("Error getting booking stats:", error);
      throw error;
    }
  }

  /**
   * Get revenue data over time
   */
  static async getRevenueData(
    hostId: string,
    startDate: Date,
    endDate: Date,
    propertyId?: string
  ): Promise<RevenueData[]> {
    try {
      let query = supabase
        .from("bookings")
        .select(
          `
          created_at,
          total_price,
          status,
          property:properties!bookings_property_id_fkey(
            host_id
          )
        `
        )
        .eq("status", "confirmed")
        .gte("created_at", format(startDate, "yyyy-MM-dd"))
        .lte("created_at", format(endDate, "yyyy-MM-dd"));

      if (propertyId) {
        query = query.eq("property_id", propertyId);
      } else {
        // Filter by host's properties
        const { data: hostProperties } = await supabase
          .from("properties")
          .select("id")
          .eq("host_id", hostId);

        if (hostProperties && hostProperties.length > 0) {
          const propertyIds = hostProperties.map((p) => p.id);
          query = query.in("property_id", propertyIds);
        }
      }

      const { data: bookings, error } = await query;

      if (error) {
        throw error;
      }

      // Group bookings by date
      const revenueByDate: Record<
        string,
        { revenue: number; bookings: number }
      > = {};

      (bookings || []).forEach((booking) => {
        const date = format(new Date(booking.created_at), "yyyy-MM-dd");
        if (!revenueByDate[date]) {
          revenueByDate[date] = { revenue: 0, bookings: 0 };
        }
        revenueByDate[date].revenue += booking.total_price;
        revenueByDate[date].bookings += 1;
      });

      // Fill in missing dates with zero values
      const allDates = eachDayOfInterval({ start: startDate, end: endDate });
      const revenueData: RevenueData[] = allDates.map((date) => {
        const dateStr = format(date, "yyyy-MM-dd");
        const dayData = revenueByDate[dateStr] || { revenue: 0, bookings: 0 };

        return {
          date: dateStr,
          revenue: dayData.revenue,
          bookings: dayData.bookings,
          averageRate:
            dayData.bookings > 0 ? dayData.revenue / dayData.bookings : 0,
        };
      });

      return revenueData;
    } catch (error) {
      console.error("Error getting revenue data:", error);
      throw error;
    }
  }

  /**
   * Get property performance metrics
   */
  static async getPropertyPerformance(
    hostId: string,
    startDate: Date,
    endDate: Date
  ): Promise<PropertyPerformance[]> {
    try {
      // Get host's properties
      const { data: properties, error: propertiesError } = await supabase
        .from("properties")
        .select("id, title")
        .eq("host_id", hostId);

      if (propertiesError) {
        throw propertiesError;
      }

      if (!properties || properties.length === 0) {
        return [];
      }

      const performanceData: PropertyPerformance[] = [];

      for (const property of properties) {
        // Get booking stats for this property
        const bookingStats = await this.getBookingStats(
          hostId,
          startDate,
          endDate,
          property.id
        );

        // Get reviews for this property
        const { data: reviews } = await supabase
          .from("reviews")
          .select("rating")
          .eq("property_id", property.id)
          .eq("review_type", "guest_to_host");

        const ratings = reviews || [];
        const averageRating =
          ratings.length > 0
            ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
            : 0;

        // Get favorite count
        const { data: favorites } = await supabase
          .from("user_favorites")
          .select("id")
          .eq("property_id", property.id);

        // Get view count (if property_views table exists)
        const { data: views } = await supabase
          .from("property_views")
          .select("id")
          .eq("property_id", property.id)
          .gte("created_at", format(startDate, "yyyy-MM-dd"))
          .lte("created_at", format(endDate, "yyyy-MM-dd"));

        const viewCount = views?.length || 0;
        const conversionRate =
          viewCount > 0 ? (bookingStats.totalBookings / viewCount) * 100 : 0;

        performanceData.push({
          propertyId: property.id,
          propertyTitle: property.title,
          totalBookings: bookingStats.totalBookings,
          totalRevenue: bookingStats.totalRevenue,
          occupancyRate: bookingStats.occupancyRate,
          averageRating: Math.round(averageRating * 100) / 100,
          reviewCount: ratings.length,
          favoriteCount: favorites?.length || 0,
          viewCount,
          conversionRate: Math.round(conversionRate * 100) / 100,
        });
      }

      return performanceData.sort((a, b) => b.totalRevenue - a.totalRevenue);
    } catch (error) {
      console.error("Error getting property performance:", error);
      throw error;
    }
  }

  /**
   * Get guest analytics
   */
  static async getGuestAnalytics(
    hostId: string,
    startDate: Date,
    endDate: Date
  ): Promise<GuestAnalytics> {
    try {
      // Get host's properties
      const { data: hostProperties } = await supabase
        .from("properties")
        .select("id")
        .eq("host_id", hostId);

      if (!hostProperties || hostProperties.length === 0) {
        return {
          totalGuests: 0,
          repeatGuests: 0,
          averageGroupSize: 0,
          guestsByCountry: [],
          guestsByAge: [],
          bookingLeadTime: 0,
        };
      }

      const propertyIds = hostProperties.map((p) => p.id);

      // Get bookings with guest information
      const { data: bookings, error } = await supabase
        .from("bookings")
        .select(
          `
          *,
          guest:profiles!bookings_guest_id_fkey(
            id,
            full_name,
            email
          )
        `
        )
        .in("property_id", propertyIds)
        .eq("status", "confirmed")
        .gte("check_in", format(startDate, "yyyy-MM-dd"))
        .lte("check_out", format(endDate, "yyyy-MM-dd"));

      if (error) {
        throw error;
      }

      const confirmedBookings = bookings || [];
      const uniqueGuests = new Set(confirmedBookings.map((b) => b.guest_id));
      const totalGuests = uniqueGuests.size;

      // Calculate repeat guests
      const guestBookingCounts: Record<string, number> = {};
      confirmedBookings.forEach((booking) => {
        guestBookingCounts[booking.guest_id] =
          (guestBookingCounts[booking.guest_id] || 0) + 1;
      });
      const repeatGuests = Object.values(guestBookingCounts).filter(
        (count) => count > 1
      ).length;

      // Calculate average group size
      const averageGroupSize =
        confirmedBookings.length > 0
          ? confirmedBookings.reduce(
              (sum, booking) => sum + booking.guests,
              0
            ) / confirmedBookings.length
          : 0;

      // Calculate booking lead time
      const leadTimes = confirmedBookings.map((booking) => {
        return differenceInDays(
          new Date(booking.check_in),
          new Date(booking.created_at)
        );
      });
      const bookingLeadTime =
        leadTimes.length > 0
          ? leadTimes.reduce((sum, days) => sum + days, 0) / leadTimes.length
          : 0;

      // Mock data for countries and age ranges (would come from guest profiles in real implementation)
      const guestsByCountry = [
        { country: "United States", count: Math.floor(totalGuests * 0.6) },
        { country: "Canada", count: Math.floor(totalGuests * 0.2) },
        { country: "United Kingdom", count: Math.floor(totalGuests * 0.1) },
        { country: "Germany", count: Math.floor(totalGuests * 0.05) },
        { country: "Other", count: Math.floor(totalGuests * 0.05) },
      ].filter((item) => item.count > 0);

      const guestsByAge = [
        { ageRange: "18-25", count: Math.floor(totalGuests * 0.15) },
        { ageRange: "26-35", count: Math.floor(totalGuests * 0.35) },
        { ageRange: "36-45", count: Math.floor(totalGuests * 0.25) },
        { ageRange: "46-55", count: Math.floor(totalGuests * 0.15) },
        { ageRange: "55+", count: Math.floor(totalGuests * 0.1) },
      ].filter((item) => item.count > 0);

      return {
        totalGuests,
        repeatGuests,
        averageGroupSize: Math.round(averageGroupSize * 100) / 100,
        guestsByCountry,
        guestsByAge,
        bookingLeadTime: Math.round(bookingLeadTime),
      };
    } catch (error) {
      console.error("Error getting guest analytics:", error);
      throw error;
    }
  }

  /**
   * Get market insights and recommendations
   */
  static async getMarketInsights(
    hostId: string,
    propertyId?: string
  ): Promise<MarketInsights> {
    try {
      // Get property location for market analysis
      let query = supabase
        .from("properties")
        .select("city, state, price_per_night");

      if (propertyId) {
        query = query.eq("id", propertyId);
      } else {
        query = query.eq("host_id", hostId);
      }

      const { data: properties, error } = await query;

      if (error) {
        throw error;
      }

      if (!properties || properties.length === 0) {
        return {
          averageMarketRate: 0,
          competitorCount: 0,
          marketOccupancy: 0,
          seasonalTrends: [],
          pricingRecommendations: [],
        };
      }

      const property = properties[0];

      // Get market data for the same location
      const { data: marketProperties } = await supabase
        .from("properties")
        .select("price_per_night")
        .eq("city", property.city)
        .eq("state", property.state)
        .eq("is_active", true);

      const marketRates = marketProperties?.map((p) => p.price_per_night) || [];
      const averageMarketRate =
        marketRates.length > 0
          ? marketRates.reduce((sum, rate) => sum + rate, 0) /
            marketRates.length
          : 0;

      const competitorCount = marketRates.length - 1; // Exclude own property

      // Mock seasonal trends (would be calculated from historical data)
      const seasonalTrends = [
        { month: "Jan", demandScore: 60 },
        { month: "Feb", demandScore: 65 },
        { month: "Mar", demandScore: 75 },
        { month: "Apr", demandScore: 80 },
        { month: "May", demandScore: 85 },
        { month: "Jun", demandScore: 95 },
        { month: "Jul", demandScore: 100 },
        { month: "Aug", demandScore: 95 },
        { month: "Sep", demandScore: 80 },
        { month: "Oct", demandScore: 75 },
        { month: "Nov", demandScore: 65 },
        { month: "Dec", demandScore: 90 },
      ];

      // Generate pricing recommendations
      const pricingRecommendations: string[] = [];
      const currentRate = property.price_per_night;

      if (currentRate < averageMarketRate * 0.8) {
        pricingRecommendations.push(
          "Consider increasing your base rate - you're priced 20% below market average"
        );
      } else if (currentRate > averageMarketRate * 1.2) {
        pricingRecommendations.push(
          "Your rate is 20% above market average - consider competitive pricing"
        );
      }

      if (competitorCount > 10) {
        pricingRecommendations.push(
          "High competition in your area - focus on unique amenities and excellent reviews"
        );
      }

      pricingRecommendations.push(
        "Set higher rates for summer months (June-August) when demand peaks"
      );
      pricingRecommendations.push(
        "Offer weekly and monthly discounts to attract longer stays"
      );

      return {
        averageMarketRate: Math.round(averageMarketRate),
        competitorCount,
        marketOccupancy: 75, // Mock market occupancy
        seasonalTrends,
        pricingRecommendations,
      };
    } catch (error) {
      console.error("Error getting market insights:", error);
      throw error;
    }
  }

  /**
   * Generate comprehensive analytics report
   */
  static async getAnalyticsReport(
    hostId: string,
    period: AnalyticsPeriod,
    propertyId?: string
  ): Promise<{
    bookingStats: BookingStats;
    revenueData: RevenueData[];
    propertyPerformance: PropertyPerformance[];
    guestAnalytics: GuestAnalytics;
    marketInsights: MarketInsights;
  }> {
    try {
      const [
        bookingStats,
        revenueData,
        propertyPerformance,
        guestAnalytics,
        marketInsights,
      ] = await Promise.all([
        this.getBookingStats(
          hostId,
          period.startDate,
          period.endDate,
          propertyId
        ),
        this.getRevenueData(
          hostId,
          period.startDate,
          period.endDate,
          propertyId
        ),
        this.getPropertyPerformance(hostId, period.startDate, period.endDate),
        this.getGuestAnalytics(hostId, period.startDate, period.endDate),
        this.getMarketInsights(hostId, propertyId),
      ]);

      return {
        bookingStats,
        revenueData,
        propertyPerformance,
        guestAnalytics,
        marketInsights,
      };
    } catch (error) {
      console.error("Error generating analytics report:", error);
      throw error;
    }
  }
}

// Mock analytics service for development
export class MockHostAnalyticsService {
  static getMockBookingStats(): BookingStats {
    return {
      totalBookings: 45,
      confirmedBookings: 38,
      pendingBookings: 4,
      cancelledBookings: 2,
      completedBookings: 35,
      totalRevenue: 12750,
      averageBookingValue: 335,
      occupancyRate: 68.5,
      averageStayLength: 3.2,
    };
  }

  static getMockRevenueData(days: number = 30): RevenueData[] {
    const data: RevenueData[] = [];
    const today = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = subDays(today, i);
      const revenue = Math.floor(Math.random() * 800) + 100;
      const bookings = Math.floor(Math.random() * 3);

      data.push({
        date: format(date, "yyyy-MM-dd"),
        revenue: bookings > 0 ? revenue : 0,
        bookings,
        averageRate: bookings > 0 ? revenue / bookings : 0,
      });
    }

    return data;
  }

  static getMockPropertyPerformance(): PropertyPerformance[] {
    return [
      {
        propertyId: "1",
        propertyTitle: "Luxury Beach House",
        totalBookings: 18,
        totalRevenue: 8100,
        occupancyRate: 75.2,
        averageRating: 4.8,
        reviewCount: 24,
        favoriteCount: 156,
        viewCount: 890,
        conversionRate: 2.02,
      },
      {
        propertyId: "2",
        propertyTitle: "Mountain Cabin Retreat",
        totalBookings: 15,
        totalRevenue: 4800,
        occupancyRate: 62.1,
        averageRating: 4.6,
        reviewCount: 18,
        favoriteCount: 89,
        viewCount: 654,
        conversionRate: 2.29,
      },
      {
        propertyId: "3",
        propertyTitle: "Downtown Penthouse",
        totalBookings: 12,
        totalRevenue: 7800,
        occupancyRate: 58.3,
        averageRating: 4.9,
        reviewCount: 15,
        favoriteCount: 203,
        viewCount: 1245,
        conversionRate: 0.96,
      },
    ];
  }

  static getMockGuestAnalytics(): GuestAnalytics {
    return {
      totalGuests: 127,
      repeatGuests: 23,
      averageGroupSize: 2.4,
      guestsByCountry: [
        { country: "United States", count: 76 },
        { country: "Canada", count: 25 },
        { country: "United Kingdom", count: 13 },
        { country: "Germany", count: 8 },
        { country: "Other", count: 5 },
      ],
      guestsByAge: [
        { ageRange: "18-25", count: 19 },
        { ageRange: "26-35", count: 44 },
        { ageRange: "36-45", count: 32 },
        { ageRange: "46-55", count: 19 },
        { ageRange: "55+", count: 13 },
      ],
      bookingLeadTime: 18,
    };
  }

  static getMockMarketInsights(): MarketInsights {
    return {
      averageMarketRate: 285,
      competitorCount: 47,
      marketOccupancy: 72.3,
      seasonalTrends: [
        { month: "Jan", demandScore: 60 },
        { month: "Feb", demandScore: 65 },
        { month: "Mar", demandScore: 75 },
        { month: "Apr", demandScore: 80 },
        { month: "May", demandScore: 85 },
        { month: "Jun", demandScore: 95 },
        { month: "Jul", demandScore: 100 },
        { month: "Aug", demandScore: 95 },
        { month: "Sep", demandScore: 80 },
        { month: "Oct", demandScore: 75 },
        { month: "Nov", demandScore: 65 },
        { month: "Dec", demandScore: 90 },
      ],
      pricingRecommendations: [
        "Your rates are competitive with the market average",
        "Consider 15% premium for summer months (June-August)",
        "Offer 10% weekly discount to attract longer stays",
        "Holiday season rates could be increased by 25%",
      ],
    };
  }
}
