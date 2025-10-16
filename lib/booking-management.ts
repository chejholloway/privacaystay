// Advanced Booking Management System

import { supabase } from "@/lib/supabase";
import { format, differenceInDays, addDays, isBefore, isAfter } from "date-fns";
import { MessagingService } from "@/lib/messaging-service";
import { NotificationService } from "@/lib/notification-service";

export interface Booking {
  id: string;
  propertyId: string;
  hostId: string;
  guestId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  adults: number;
  children: number;
  infants: number;
  pets: number;
  totalPrice: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  specialRequests?: string;
  createdAt: string;
  updatedAt: string;
  property?: {
    id: string;
    title: string;
    address: string;
    images: string[];
    pricePerNight: number;
    maxGuests: number;
  };
  host?: {
    id: string;
    full_name: string;
    email: string;
    phone?: string;
  };
  guest?: {
    id: string;
    full_name: string;
    email: string;
    phone?: string;
  };
}

export interface BookingModification {
  id: string;
  bookingId: string;
  requestedBy: string;
  modificationType: ModificationType;
  originalData: Record<string, any>;
  requestedData: Record<string, any>;
  priceAdjustment: number;
  status: ModificationStatus;
  reason?: string;
  hostResponse?: string;
  createdAt: string;
  respondedAt?: string;
}

export type BookingStatus =
  | "pending"
  | "confirmed"
  | "checked_in"
  | "checked_out"
  | "completed"
  | "cancelled"
  | "refunded";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "partially_refunded"
  | "refunded"
  | "failed";

export type ModificationType =
  | "date_change"
  | "guest_count_change"
  | "cancellation"
  | "early_checkout"
  | "late_checkout";

export type ModificationStatus =
  | "pending"
  | "approved"
  | "declined"
  | "expired";

export interface CheckInInstructions {
  id: string;
  propertyId: string;
  accessMethod: "keybox" | "smart_lock" | "in_person" | "concierge";
  accessCode?: string;
  keyboxLocation?: string;
  checkInTime: string;
  checkOutTime: string;
  wifiName?: string;
  wifiPassword?: string;
  emergencyContact: string;
  houseRules: string[];
  localRecommendations: string[];
  importantNotes?: string;
}

export class BookingManagementService {
  /**
   * Request a booking modification
   */
  static async requestModification(
    bookingId: string,
    requestedBy: string,
    modificationType: ModificationType,
    requestedData: Record<string, any>,
    reason?: string
  ): Promise<BookingModification> {
    try {
      // Get current booking
      const { data: booking, error: bookingError } = await supabase
        .from("bookings")
        .select(
          `
          *,
          property:properties(id, title, price_per_night, max_guests),
          host:profiles!bookings_host_id_fkey(id, full_name, email),
          guest:profiles!bookings_guest_id_fkey(id, full_name, email)
        `
        )
        .eq("id", bookingId)
        .single();

      if (bookingError) {
        throw bookingError;
      }
      if (!booking) {
        throw new Error("Booking not found");
      }

      // Calculate price adjustment
      const priceAdjustment = await this.calculatePriceAdjustment(
        booking,
        modificationType,
        requestedData
      );

      // Create modification request
      const modificationData = {
        booking_id: bookingId,
        requested_by: requestedBy,
        modification_type: modificationType,
        original_data: {
          check_in: booking.check_in,
          check_out: booking.check_out,
          guests: booking.guests,
          adults: booking.adults,
          children: booking.children,
          infants: booking.infants,
          pets: booking.pets,
          total_price: booking.total_price,
        },
        requested_data: requestedData,
        price_adjustment: priceAdjustment,
        status: "pending",
        reason,
      };

      const { data: modification, error } = await supabase
        .from("booking_modifications")
        .insert([modificationData])
        .select()
        .single();

      if (error) {
        throw error;
      }

      // Send notification to host/guest
      const recipientId =
        requestedBy === booking.host_id ? booking.guest_id : booking.host_id;
      const recipientRole = requestedBy === booking.host_id ? "guest" : "host";

      await NotificationService.createNotification(
        recipientId,
        "guest_message",
        {
          bookingId,
          propertyName: booking.property?.title || "Property",
          modificationType,
          requesterName:
            requestedBy === booking.host_id
              ? booking.host?.full_name
              : booking.guest?.full_name,
          modificationId: modification.id,
        }
      );

      // Send message with modification details
      const conversationId = await this.getOrCreateConversation(
        booking.host_id,
        booking.guest_id,
        booking.property_id,
        bookingId
      );

      const messageContent = this.generateModificationMessage(
        modificationType,
        requestedData,
        priceAdjustment,
        reason,
        recipientRole
      );

      await MessagingService.sendMessage(
        conversationId,
        requestedBy,
        recipientId,
        messageContent,
        "text"
      );

      return modification;
    } catch (error) {
      console.error("Error requesting modification:", error);
      throw error;
    }
  }

  /**
   * Respond to a booking modification request
   */
  static async respondToModification(
    modificationId: string,
    responderId: string,
    approved: boolean,
    hostResponse?: string
  ): Promise<BookingModification> {
    try {
      // Get modification request
      const { data: modification, error: modError } = await supabase
        .from("booking_modifications")
        .select(
          `
          *,
          booking:bookings(
            *,
            property:properties(id, title),
            host:profiles!bookings_host_id_fkey(id, full_name),
            guest:profiles!bookings_guest_id_fkey(id, full_name)
          )
        `
        )
        .eq("id", modificationId)
        .single();

      if (modError) {
        throw modError;
      }
      if (!modification) {
        throw new Error("Modification request not found");
      }

      const status = approved ? "approved" : "declined";

      // Update modification status
      const { data: updatedModification, error } = await supabase
        .from("booking_modifications")
        .update({
          status,
          host_response: hostResponse,
          responded_at: new Date().toISOString(),
        })
        .eq("id", modificationId)
        .select()
        .single();

      if (error) {
        throw error;
      }

      // If approved, update the booking
      if (approved) {
        await this.applyModification(modification.booking_id, modification);
      }

      // Send notification to requester
      const requesterId = modification.requested_by;
      await NotificationService.createNotification(
        requesterId,
        "guest_message",
        {
          bookingId: modification.booking_id,
          propertyName: modification.booking?.property?.title || "Property",
          status: approved ? "approved" : "declined",
          responderName:
            modification.booking?.host?.full_name ||
            modification.booking?.guest?.full_name,
        }
      );

      return updatedModification;
    } catch (error) {
      console.error("Error responding to modification:", error);
      throw error;
    }
  }

  /**
   * Cancel a booking with refund processing
   */
  static async cancelBooking(
    bookingId: string,
    cancelledBy: string,
    reason: string,
    refundAmount?: number
  ): Promise<Booking> {
    try {
      // Get booking details
      const { data: booking, error: bookingError } = await supabase
        .from("bookings")
        .select(
          `
          *,
          property:properties(id, title),
          host:profiles!bookings_host_id_fkey(id, full_name),
          guest:profiles!bookings_guest_id_fkey(id, full_name)
        `
        )
        .eq("id", bookingId)
        .single();

      if (bookingError) {
        throw bookingError;
      }

      // Calculate refund amount based on cancellation policy
      const calculatedRefund =
        refundAmount ?? this.calculateRefundAmount(booking);

      // Update booking status
      const { data: updatedBooking, error } = await supabase
        .from("bookings")
        .update({
          status: "cancelled",
          payment_status: calculatedRefund > 0 ? "partially_refunded" : "paid",
          updated_at: new Date().toISOString(),
        })
        .eq("id", bookingId)
        .select()
        .single();

      if (error) {
        throw error;
      }

      // Send notifications
      const otherPartyId =
        cancelledBy === booking.host_id ? booking.guest_id : booking.host_id;

      await NotificationService.createNotification(
        otherPartyId,
        "guest_message",
        {
          bookingId,
          propertyName: booking.property?.title || "Property",
          cancelledBy: cancelledBy === booking.host_id ? "host" : "guest",
          refundAmount: calculatedRefund,
        }
      );

      return updatedBooking;
    } catch (error) {
      console.error("Error cancelling booking:", error);
      throw error;
    }
  }

  /**
   * Send automated check-in instructions
   */
  static async sendCheckInInstructions(bookingId: string): Promise<void> {
    try {
      // Get booking and check-in instructions
      const { data: booking, error: bookingError } = await supabase
        .from("bookings")
        .select(
          `
          *,
          property:properties(
            id, title, address
          ),
          host:profiles!bookings_host_id_fkey(id, full_name),
          guest:profiles!bookings_guest_id_fkey(id, full_name, email)
        `
        )
        .eq("id", bookingId)
        .single();

      if (bookingError) {
        throw bookingError;
      }

      // Create conversation if it doesn't exist
      const conversationId = await this.getOrCreateConversation(
        booking.host_id,
        booking.guest_id,
        booking.property_id,
        bookingId
      );

      // Send check-in instructions using template
      await MessagingService.sendTemplateMessage(
        conversationId,
        booking.host_id,
        booking.guest_id,
        "pre_arrival",
        {
          guestName: booking.guest?.full_name || "Guest",
          propertyName: booking.property?.title || "Property",
          propertyAddress:
            booking.property?.address || "Address will be provided",
          checkInTime: "3:00 PM",
          accessInstructions: "Instructions will be provided",
          wifiName: "WiFi details available on arrival",
          wifiPassword: "See welcome book",
          hostName: booking.host?.full_name || "Your Host",
        }
      );

      // Send notification
      await NotificationService.createNotification(
        booking.guest_id,
        "check_in_reminder",
        {
          propertyName: booking.property?.title || "Property",
          checkInDate: format(new Date(booking.check_in), "MMM d"),
          hostName: booking.host?.full_name || "Your Host",
        }
      );
    } catch (error) {
      console.error("Error sending check-in instructions:", error);
      throw error;
    }
  }

  /**
   * Process automated check-out
   */
  static async processCheckOut(bookingId: string): Promise<void> {
    try {
      // Update booking status
      const { data: booking, error } = await supabase
        .from("bookings")
        .update({ status: "checked_out" })
        .eq("id", bookingId)
        .select(
          `
          *,
          property:properties(id, title),
          host:profiles!bookings_host_id_fkey(id, full_name),
          guest:profiles!bookings_guest_id_fkey(id, full_name)
        `
        )
        .single();

      if (error) {
        throw error;
      }

      // Send check-out confirmation and review request
      const conversationId = await this.getOrCreateConversation(
        booking.host_id,
        booking.guest_id,
        booking.property_id,
        bookingId
      );

      await MessagingService.sendTemplateMessage(
        conversationId,
        booking.host_id,
        booking.guest_id,
        "post_stay",
        {
          guestName: booking.guest?.full_name || "Guest",
          propertyName: booking.property?.title || "Property",
          hostName: booking.host?.full_name || "Your Host",
        }
      );
    } catch (error) {
      console.error("Error processing check-out:", error);
      throw error;
    }
  }

  /**
   * Private helper methods
   */
  private static async calculatePriceAdjustment(
    booking: any,
    modificationType: ModificationType,
    requestedData: Record<string, any>
  ): Promise<number> {
    switch (modificationType) {
      case "date_change":
        const originalNights = differenceInDays(
          new Date(booking.check_out),
          new Date(booking.check_in)
        );
        const newNights = differenceInDays(
          new Date(requestedData.checkOut),
          new Date(requestedData.checkIn)
        );
        const nightsDiff = newNights - originalNights;
        return nightsDiff * booking.property.price_per_night;

      case "guest_count_change":
        const guestDiff = requestedData.guests - booking.guests;
        // Assume $25 per additional guest per night
        const nights = differenceInDays(
          new Date(booking.check_out),
          new Date(booking.check_in)
        );
        return guestDiff > 0 ? guestDiff * 25 * nights : 0;

      case "cancellation":
        return -this.calculateRefundAmount(booking);

      default:
        return 0;
    }
  }

  private static calculateRefundAmount(booking: any): number {
    const checkInDate = new Date(booking.check_in);
    const now = new Date();
    const daysUntilCheckIn = differenceInDays(checkInDate, now);

    // Flexible cancellation policy
    if (daysUntilCheckIn >= 7) {
      return booking.total_price * 0.95; // 95% refund
    } else if (daysUntilCheckIn >= 3) {
      return booking.total_price * 0.5; // 50% refund
    } else if (daysUntilCheckIn >= 1) {
      return booking.total_price * 0.25; // 25% refund
    } else {
      return 0; // No refund for same-day cancellation
    }
  }

  private static generateModificationMessage(
    modificationType: ModificationType,
    requestedData: Record<string, any>,
    priceAdjustment: number,
    reason?: string,
    recipientRole?: string
  ): string {
    const baseMessage = `I'd like to request a ${modificationType.replace("_", " ")} for this booking.`;

    let details = "";
    switch (modificationType) {
      case "date_change":
        details = `New dates: ${format(new Date(requestedData.checkIn), "MMM d")} - ${format(new Date(requestedData.checkOut), "MMM d")}`;
        break;
      case "guest_count_change":
        details = `New guest count: ${requestedData.guests} guests`;
        break;
      case "cancellation":
        details = "I need to cancel this booking";
        break;
    }

    const priceInfo =
      priceAdjustment !== 0
        ? `\n\nPrice adjustment: ${priceAdjustment > 0 ? "+" : ""}$${Math.abs(priceAdjustment)}`
        : "";

    const reasonText = reason ? `\n\nReason: ${reason}` : "";

    return `${baseMessage}\n\n${details}${priceInfo}${reasonText}\n\nPlease let me know if this works for you!`;
  }

  private static async getOrCreateConversation(
    hostId: string,
    guestId: string,
    propertyId: string,
    bookingId: string
  ): Promise<string> {
    // Check if conversation exists
    const { data: existingConversation } = await supabase
      .from("conversations")
      .select("id")
      .eq("host_id", hostId)
      .eq("guest_id", guestId)
      .eq("booking_id", bookingId)
      .single();

    if (existingConversation) {
      return existingConversation.id;
    }

    // Create new conversation
    const { data: property } = await supabase
      .from("properties")
      .select("title")
      .eq("id", propertyId)
      .single();

    const conversation = await MessagingService.createConversation(
      hostId,
      guestId,
      `Booking: ${property?.title || "Property"}`,
      propertyId,
      bookingId
    );

    return conversation.id;
  }

  private static async applyModification(
    bookingId: string,
    modification: any
  ): Promise<void> {
    const updateData: any = {};

    if (modification.modification_type === "date_change") {
      updateData.check_in = modification.requested_data.checkIn;
      updateData.check_out = modification.requested_data.checkOut;
    }

    if (modification.modification_type === "guest_count_change") {
      updateData.guests = modification.requested_data.guests;
      updateData.adults =
        modification.requested_data.adults ||
        modification.requested_data.guests;
      updateData.children = modification.requested_data.children || 0;
    }

    if (modification.price_adjustment !== 0) {
      const { data: currentBooking } = await supabase
        .from("bookings")
        .select("total_price")
        .eq("id", bookingId)
        .single();

      if (currentBooking) {
        updateData.total_price =
          currentBooking.total_price + modification.price_adjustment;
      }
    }

    updateData.updated_at = new Date().toISOString();

    await supabase.from("bookings").update(updateData).eq("id", bookingId);
  }

  /**
   * Get booking modifications for a booking
   */
  static async getBookingModifications(
    bookingId: string
  ): Promise<BookingModification[]> {
    try {
      const { data: modifications, error } = await supabase
        .from("booking_modifications")
        .select("*")
        .eq("booking_id", bookingId)
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      return modifications || [];
    } catch (error) {
      console.error("Error getting booking modifications:", error);
      throw error;
    }
  }

  /**
   * Schedule automated booking communications
   */
  static async scheduleBookingCommunications(bookingId: string): Promise<void> {
    try {
      const { data: booking } = await supabase
        .from("bookings")
        .select("check_in, check_out, status")
        .eq("id", bookingId)
        .single();

      if (!booking || booking.status !== "confirmed") {
        return;
      }

      const checkInDate = new Date(booking.check_in);
      const checkOutDate = new Date(booking.check_out);
      const now = new Date();

      // Schedule check-in instructions (24 hours before)
      const checkInReminderTime = new Date(
        checkInDate.getTime() - 24 * 60 * 60 * 1000
      );
      if (isAfter(checkInReminderTime, now)) {
        setTimeout(() => {
          this.sendCheckInInstructions(bookingId);
        }, checkInReminderTime.getTime() - now.getTime());
      }

      // Schedule check-out processing (on check-out date)
      if (isAfter(checkOutDate, now)) {
        setTimeout(() => {
          this.processCheckOut(bookingId);
        }, checkOutDate.getTime() - now.getTime());
      }
    } catch (error) {
      console.error("Error scheduling booking communications:", error);
    }
  }
}

// Mock booking management service for development
export class MockBookingManagementService {
  static getMockBookings(userId: string): Booking[] {
    return [
      {
        id: "1",
        propertyId: "prop1",
        hostId: "host1",
        guestId: "guest1",
        checkIn: "2024-12-15",
        checkOut: "2024-12-18",
        guests: 4,
        adults: 2,
        children: 2,
        infants: 0,
        pets: 0,
        totalPrice: 1350,
        status: "confirmed",
        paymentStatus: "paid",
        createdAt: "2024-12-01T10:00:00Z",
        updatedAt: "2024-12-01T10:00:00Z",
        property: {
          id: "prop1",
          title: "Luxury Beach House",
          address: "123 Ocean Drive, Malibu, CA",
          images: ["/images/beach-house-1.jpg"],
          pricePerNight: 450,
          maxGuests: 8,
        },
        host: {
          id: "host1",
          full_name: "Sarah Johnson",
          email: "sarah@example.com",
          phone: "+1-555-0123",
        },
        guest: {
          id: "guest1",
          full_name: "Mike Davis",
          email: "mike@example.com",
          phone: "+1-555-0456",
        },
      },
    ];
  }

  static getMockModifications(bookingId: string): BookingModification[] {
    return [
      {
        id: "1",
        bookingId,
        requestedBy: "guest1",
        modificationType: "date_change",
        originalData: {
          checkIn: "2024-12-15",
          checkOut: "2024-12-18",
        },
        requestedData: {
          checkIn: "2024-12-16",
          checkOut: "2024-12-19",
        },
        priceAdjustment: 0,
        status: "pending",
        reason: "Flight delay, need to arrive one day later",
        createdAt: "2024-12-10T14:30:00Z",
      },
    ];
  }
}
