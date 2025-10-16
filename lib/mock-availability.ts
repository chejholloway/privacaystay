// Mock availability data for development

import {
  format,
  addDays,
  eachDayOfInterval,
  startOfMonth,
  endOfMonth,
  addMonths,
} from "date-fns";

export interface MockAvailabilityDay {
  date: string;
  isAvailable: boolean;
  priceOverride?: number;
  minimumStay: number;
  hasBooking: boolean;
  bookingStatus?: "confirmed" | "pending";
}

export interface MockBooking {
  id: string;
  checkIn: string;
  checkOut: string;
  guestName: string;
  guests: number;
  status: "confirmed" | "pending" | "cancelled";
  totalPrice: number;
}

export class MockAvailabilityService {
  private static generateMockAvailability(
    propertyId: string,
    startDate: Date,
    endDate: Date
  ): MockAvailabilityDay[] {
    const days = eachDayOfInterval({ start: startDate, end: endDate });
    const mockData: MockAvailabilityDay[] = [];

    days.forEach((date, index) => {
      const dateStr = format(date, "yyyy-MM-dd");
      const dayOfWeek = date.getDay();

      // Create some realistic patterns
      const isWeekend = dayOfWeek === 5 || dayOfWeek === 6;
      const isHoliday = Math.random() < 0.05; // 5% chance of being a holiday
      const hasBooking = Math.random() < 0.3; // 30% chance of being booked
      const isBlocked = !hasBooking && Math.random() < 0.1; // 10% chance of being blocked

      let priceOverride: number | undefined;
      if (isWeekend) {
        priceOverride = Math.random() < 0.7 ? 180 : undefined; // 70% chance of weekend pricing
      }
      if (isHoliday) {
        priceOverride = 250; // Holiday pricing
      }

      mockData.push({
        date: dateStr,
        isAvailable: !hasBooking && !isBlocked,
        priceOverride,
        minimumStay: isHoliday ? 3 : 1,
        hasBooking,
        bookingStatus: hasBooking
          ? Math.random() < 0.9
            ? "confirmed"
            : "pending"
          : undefined,
      });
    });

    return mockData;
  }

  static getMockAvailability(
    propertyId: string,
    startDate: Date,
    endDate: Date
  ): MockAvailabilityDay[] {
    // In a real app, this would be cached or stored
    return this.generateMockAvailability(propertyId, startDate, endDate);
  }

  static getMockBookings(propertyId: string): MockBooking[] {
    const today = new Date();
    const bookings: MockBooking[] = [];

    // Generate some upcoming bookings
    for (let i = 0; i < 5; i++) {
      const checkIn = addDays(today, Math.floor(Math.random() * 60) + 1); // 1-60 days from now
      const nights = Math.floor(Math.random() * 7) + 1; // 1-7 nights
      const checkOut = addDays(checkIn, nights);

      bookings.push({
        id: `booking-${i + 1}`,
        checkIn: format(checkIn, "yyyy-MM-dd"),
        checkOut: format(checkOut, "yyyy-MM-dd"),
        guestName: [
          "John Smith",
          "Sarah Johnson",
          "Mike Wilson",
          "Emma Davis",
          "Alex Brown",
        ][i],
        guests: Math.floor(Math.random() * 4) + 1,
        status: Math.random() < 0.8 ? "confirmed" : "pending",
        totalPrice: nights * (150 + Math.floor(Math.random() * 100)),
      });
    }

    return bookings.sort(
      (a, b) => new Date(a.checkIn).getTime() - new Date(b.checkIn).getTime()
    );
  }

  static getMockStats(propertyId: string): {
    total_days: number;
    available_days: number;
    blocked_days: number;
    booked_days: number;
    custom_price_days: number;
    occupancy_rate: number;
  } {
    // Generate realistic stats
    const totalDays = 90; // 3 months
    const bookedDays = Math.floor(totalDays * 0.35); // 35% occupancy
    const blockedDays = Math.floor(totalDays * 0.1); // 10% blocked
    const availableDays = totalDays - bookedDays - blockedDays;
    const customPriceDays = Math.floor(totalDays * 0.2); // 20% custom pricing
    const occupancyRate = Math.round((bookedDays / totalDays) * 100);

    return {
      total_days: totalDays,
      available_days: availableDays,
      blocked_days: blockedDays,
      booked_days: bookedDays,
      custom_price_days: customPriceDays,
      occupancy_rate: occupancyRate,
    };
  }
}

// Fallback function to check if we should use mock data
export function shouldUseMockData(): boolean {
  // Check if we're in development mode or if Supabase is not configured
  return (
    process.env.NODE_ENV === "development" ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL.includes("localhost")
  );
}
