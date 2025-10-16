// Smart notification generator for automated alerts and insights

import {
  NotificationService,
  NotificationType,
} from "@/lib/notification-service";
import { supabase } from "@/lib/supabase";
import {
  format,
  addDays,
  subDays,
  isAfter,
  isBefore,
  differenceInDays,
} from "date-fns";

export interface SmartNotificationRule {
  id: string;
  name: string;
  description: string;
  type: NotificationType;
  enabled: boolean;
  conditions: NotificationCondition[];
  frequency: "immediate" | "daily" | "weekly";
  lastTriggered?: string;
}

export interface NotificationCondition {
  field: string;
  operator: "equals" | "greater_than" | "less_than" | "contains" | "between";
  value: any;
  threshold?: number;
}

export class SmartNotificationGenerator {
  /**
   * Generate all smart notifications for a user
   */
  static async generateNotifications(userId: string): Promise<void> {
    try {
      // Get user's properties
      const { data: properties } = await supabase
        .from("properties")
        .select("*")
        .eq("host_id", userId)
        .eq("is_active", true);

      if (!properties || properties.length === 0) {
        return;
      }

      // Run all notification checks
      await Promise.all([
        this.checkUpcomingCheckIns(userId, properties),
        this.checkUpcomingCheckOuts(userId, properties),
        this.checkCalendarGaps(userId, properties),
        this.checkPriceOptimization(userId, properties),
        this.checkMaintenanceReminders(userId, properties),
        this.checkRevenueMilestones(userId),
        this.checkPropertyPerformance(userId, properties),
        this.checkSeasonalPricing(userId, properties),
        this.checkCompetitorAlerts(userId, properties),
        this.checkGuestMessages(userId),
        this.checkReviewReminders(userId, properties),
      ]);
    } catch (error) {
      console.error("Error generating smart notifications:", error);
    }
  }

  /**
   * Check for upcoming check-ins (tomorrow)
   */
  private static async checkUpcomingCheckIns(
    userId: string,
    properties: any[]
  ): Promise<void> {
    const tomorrow = addDays(new Date(), 1);
    const tomorrowStr = format(tomorrow, "yyyy-MM-dd");

    for (const property of properties) {
      const { data: bookings } = await supabase
        .from("bookings")
        .select("*, guest:profiles!bookings_guest_id_fkey(full_name)")
        .eq("property_id", property.id)
        .eq("check_in", tomorrowStr)
        .eq("status", "confirmed");

      for (const booking of bookings || []) {
        // Check if notification already sent
        const { data: existing } = await supabase
          .from("notifications")
          .select("id")
          .eq("user_id", userId)
          .eq("type", "check_in_reminder")
          .eq("data->>bookingId", booking.id)
          .gte("created_at", format(new Date(), "yyyy-MM-dd"));

        if (!existing || existing.length === 0) {
          await NotificationService.createNotification(
            userId,
            "check_in_reminder",
            {
              propertyName: property.title,
              guestName: booking.guest?.full_name || "Guest",
              bookingId: booking.id,
              propertyId: property.id,
            }
          );
        }
      }
    }
  }

  /**
   * Check for upcoming check-outs (today)
   */
  private static async checkUpcomingCheckOuts(
    userId: string,
    properties: any[]
  ): Promise<void> {
    const today = format(new Date(), "yyyy-MM-dd");

    for (const property of properties) {
      const { data: bookings } = await supabase
        .from("bookings")
        .select("*, guest:profiles!bookings_guest_id_fkey(full_name)")
        .eq("property_id", property.id)
        .eq("check_out", today)
        .eq("status", "confirmed");

      for (const booking of bookings || []) {
        // Check if notification already sent
        const { data: existing } = await supabase
          .from("notifications")
          .select("id")
          .eq("user_id", userId)
          .eq("type", "check_out_reminder")
          .eq("data->>bookingId", booking.id)
          .gte("created_at", today);

        if (!existing || existing.length === 0) {
          await NotificationService.createNotification(
            userId,
            "check_out_reminder",
            {
              propertyName: property.title,
              guestName: booking.guest?.full_name || "Guest",
              bookingId: booking.id,
              propertyId: property.id,
            }
          );
        }
      }
    }
  }

  /**
   * Check for calendar gaps that could be optimized
   */
  private static async checkCalendarGaps(
    userId: string,
    properties: any[]
  ): Promise<void> {
    const today = new Date();
    const nextMonth = addDays(today, 30);

    for (const property of properties) {
      const { data: bookings } = await supabase
        .from("bookings")
        .select("check_in, check_out")
        .eq("property_id", property.id)
        .eq("status", "confirmed")
        .gte("check_in", format(today, "yyyy-MM-dd"))
        .lte("check_out", format(nextMonth, "yyyy-MM-dd"))
        .order("check_in");

      if (!bookings || bookings.length < 2) {
        continue;
      }

      // Find gaps between bookings
      for (let i = 0; i < bookings.length - 1; i++) {
        const currentCheckOut = new Date(bookings[i].check_out);
        const nextCheckIn = new Date(bookings[i + 1].check_in);
        const gapDays = differenceInDays(nextCheckIn, currentCheckOut);

        // Alert for gaps of 3-7 days (good opportunity to fill)
        if (gapDays >= 3 && gapDays <= 7) {
          // Check if notification already sent for this gap
          const { data: existing } = await supabase
            .from("notifications")
            .select("id")
            .eq("user_id", userId)
            .eq("type", "calendar_gap")
            .eq("data->>propertyId", property.id)
            .eq("data->>startDate", format(currentCheckOut, "yyyy-MM-dd"))
            .gte("created_at", format(subDays(today, 1), "yyyy-MM-dd"));

          if (!existing || existing.length === 0) {
            await NotificationService.createNotification(
              userId,
              "calendar_gap",
              {
                propertyName: property.title,
                gapDays: gapDays.toString(),
                startDate: format(currentCheckOut, "MMM d"),
                propertyId: property.id,
              }
            );
          }
        }
      }
    }
  }

  /**
   * Check for price optimization opportunities
   */
  private static async checkPriceOptimization(
    userId: string,
    properties: any[]
  ): Promise<void> {
    for (const property of properties) {
      // Get recent booking performance
      const { data: recentBookings } = await supabase
        .from("bookings")
        .select("*")
        .eq("property_id", property.id)
        .eq("status", "confirmed")
        .gte("created_at", format(subDays(new Date(), 30), "yyyy-MM-dd"));

      const bookingCount = recentBookings?.length || 0;
      const currentRate = property.price_per_night;

      // Get market data for comparison
      const { data: marketProperties } = await supabase
        .from("properties")
        .select("price_per_night")
        .eq("city", property.city)
        .eq("state", property.state)
        .eq("is_active", true)
        .neq("id", property.id);

      if (!marketProperties || marketProperties.length === 0) {
        continue;
      }

      const marketRates = marketProperties.map((p) => p.price_per_night);
      const avgMarketRate =
        marketRates.reduce((sum, rate) => sum + rate, 0) / marketRates.length;

      let recommendation = "";
      let shouldNotify = false;

      // High demand, low price
      if (bookingCount > 5 && currentRate < avgMarketRate * 0.8) {
        recommendation = `High demand detected! Consider increasing your rate from $${currentRate} to $${Math.round(avgMarketRate * 0.9)} (market average: $${Math.round(avgMarketRate)})`;
        shouldNotify = true;
      }
      // Low demand, high price
      else if (bookingCount < 2 && currentRate > avgMarketRate * 1.2) {
        recommendation = `Low booking activity. Consider reducing your rate from $${currentRate} to $${Math.round(avgMarketRate * 1.1)} to attract more guests`;
        shouldNotify = true;
      }
      // Weekend pricing opportunity
      else if (bookingCount > 3) {
        recommendation = `Good booking activity! Consider implementing weekend premiums to maximize revenue`;
        shouldNotify = true;
      }

      if (shouldNotify) {
        // Check if similar notification sent recently
        const { data: existing } = await supabase
          .from("notifications")
          .select("id")
          .eq("user_id", userId)
          .eq("type", "price_optimization")
          .eq("data->>propertyId", property.id)
          .gte("created_at", format(subDays(new Date(), 7), "yyyy-MM-dd"));

        if (!existing || existing.length === 0) {
          await NotificationService.createNotification(
            userId,
            "price_optimization",
            {
              propertyName: property.title,
              recommendation,
              propertyId: property.id,
              currentRate: currentRate.toString(),
              marketRate: Math.round(avgMarketRate).toString(),
            }
          );
        }
      }
    }
  }

  /**
   * Check for maintenance reminders
   */
  private static async checkMaintenanceReminders(
    userId: string,
    properties: any[]
  ): Promise<void> {
    // This would integrate with a maintenance scheduling system
    // For now, we'll create sample maintenance reminders based on booking activity

    for (const property of properties) {
      const { data: recentBookings } = await supabase
        .from("bookings")
        .select("check_out")
        .eq("property_id", property.id)
        .eq("status", "completed")
        .order("check_out", { ascending: false })
        .limit(10);

      if (!recentBookings || recentBookings.length === 0) {
        continue;
      }

      const bookingCount = recentBookings.length;

      // Suggest deep cleaning after every 5 bookings
      if (bookingCount % 5 === 0) {
        const { data: existing } = await supabase
          .from("notifications")
          .select("id")
          .eq("user_id", userId)
          .eq("type", "maintenance_reminder")
          .eq("data->>propertyId", property.id)
          .eq("data->>task", "deep_cleaning")
          .gte("created_at", format(subDays(new Date(), 14), "yyyy-MM-dd"));

        if (!existing || existing.length === 0) {
          await NotificationService.createNotification(
            userId,
            "maintenance_reminder",
            {
              propertyName: property.title,
              maintenanceTask: "Deep cleaning",
              dueDate: format(addDays(new Date(), 3), "MMM d"),
              propertyId: property.id,
              task: "deep_cleaning",
            }
          );
        }
      }
    }
  }

  /**
   * Check for revenue milestones
   */
  private static async checkRevenueMilestones(userId: string): Promise<void> {
    const startOfMonth = format(
      new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      "yyyy-MM-dd"
    );

    const { data: monthlyBookings } = await supabase
      .from("bookings")
      .select(
        "total_price, property:properties!bookings_property_id_fkey(host_id)"
      )
      .eq("property.host_id", userId)
      .eq("status", "confirmed")
      .gte("created_at", startOfMonth);

    if (!monthlyBookings || monthlyBookings.length === 0) {
      return;
    }

    const monthlyRevenue = monthlyBookings.reduce(
      (sum, booking) => sum + booking.total_price,
      0
    );

    const milestones = [1000, 2500, 5000, 10000, 25000, 50000];

    for (const milestone of milestones) {
      if (monthlyRevenue >= milestone) {
        // Check if milestone notification already sent
        const { data: existing } = await supabase
          .from("notifications")
          .select("id")
          .eq("user_id", userId)
          .eq("type", "revenue_milestone")
          .eq("data->>milestone", milestone.toString())
          .eq("data->>period", "month")
          .gte("created_at", startOfMonth);

        if (!existing || existing.length === 0) {
          await NotificationService.createNotification(
            userId,
            "revenue_milestone",
            {
              milestone: milestone.toString(),
              period: "month",
              actualRevenue: Math.round(monthlyRevenue).toString(),
            }
          );
          break; // Only send one milestone notification
        }
      }
    }
  }

  /**
   * Check property performance and send insights
   */
  private static async checkPropertyPerformance(
    userId: string,
    properties: any[]
  ): Promise<void> {
    // This would analyze property performance trends and send insights
    // Implementation would compare current month vs previous month performance
  }

  /**
   * Check for seasonal pricing opportunities
   */
  private static async checkSeasonalPricing(
    userId: string,
    properties: any[]
  ): Promise<void> {
    const currentMonth = new Date().getMonth();
    const seasons = {
      11: "Holiday", // December
      0: "New Year", // January
      5: "Summer", // June
      6: "Summer", // July
      7: "Summer", // August
    };

    const currentSeason = seasons[currentMonth as keyof typeof seasons];

    if (currentSeason) {
      for (const property of properties) {
        // Check if seasonal pricing notification sent this month
        const { data: existing } = await supabase
          .from("notifications")
          .select("id")
          .eq("user_id", userId)
          .eq("type", "seasonal_pricing")
          .eq("data->>propertyId", property.id)
          .eq("data->>season", currentSeason)
          .gte(
            "created_at",
            format(
              new Date(new Date().getFullYear(), currentMonth, 1),
              "yyyy-MM-dd"
            )
          );

        if (!existing || existing.length === 0) {
          await NotificationService.createNotification(
            userId,
            "seasonal_pricing",
            {
              propertyName: property.title,
              season: currentSeason,
              propertyId: property.id,
            }
          );
        }
      }
    }
  }

  /**
   * Check for competitor pricing alerts
   */
  private static async checkCompetitorAlerts(
    userId: string,
    properties: any[]
  ): Promise<void> {
    // This would integrate with market data APIs to compare competitor pricing
    // For now, we'll create sample alerts based on local market analysis
  }

  /**
   * Check for unread guest messages
   */
  private static async checkGuestMessages(userId: string): Promise<void> {
    // This would check for unread messages from guests
    // Implementation would depend on messaging system structure
  }

  /**
   * Check for review reminders
   */
  private static async checkReviewReminders(
    userId: string,
    properties: any[]
  ): Promise<void> {
    // Check for completed bookings without reviews from guests
    const threeDaysAgo = format(subDays(new Date(), 3), "yyyy-MM-dd");

    for (const property of properties) {
      const { data: completedBookings } = await supabase
        .from("bookings")
        .select("*, guest:profiles!bookings_guest_id_fkey(full_name)")
        .eq("property_id", property.id)
        .eq("status", "completed")
        .eq("check_out", threeDaysAgo);

      for (const booking of completedBookings || []) {
        // Check if guest has left a review
        const { data: review } = await supabase
          .from("reviews")
          .select("id")
          .eq("booking_id", booking.id)
          .eq("review_type", "guest_to_host");

        if (!review || review.length === 0) {
          // Check if reminder already sent
          const { data: existing } = await supabase
            .from("notifications")
            .select("id")
            .eq("user_id", userId)
            .eq("type", "guest_message")
            .eq("data->>bookingId", booking.id)
            .eq("data->>type", "review_reminder")
            .gte("created_at", threeDaysAgo);

          if (!existing || existing.length === 0) {
            await NotificationService.createNotification(
              userId,
              "guest_message",
              {
                propertyName: property.title,
                guestName: booking.guest?.full_name || "Guest",
                bookingId: booking.id,
                type: "review_reminder",
              },
              `Consider following up with ${booking.guest?.full_name || "your guest"} about their stay at ${property.title}`
            );
          }
        }
      }
    }
  }

  /**
   * Schedule smart notifications to run periodically
   */
  static async scheduleNotifications(): Promise<void> {
    // This would be called by a cron job or scheduled task
    try {
      // Get all active hosts
      const { data: hosts } = await supabase
        .from("profiles")
        .select("id")
        .eq("is_host", true);

      if (!hosts) {
        return;
      }

      // Generate notifications for each host
      for (const host of hosts) {
        await this.generateNotifications(host.id);

        // Add delay to avoid overwhelming the system
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    } catch (error) {
      console.error("Error scheduling notifications:", error);
    }
  }
}
