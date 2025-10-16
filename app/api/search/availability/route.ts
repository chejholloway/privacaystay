import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { validateAvailabilityRequest } from "@/lib/search-validation";
import { AvailabilityResponse } from "@/types/search";

// Force dynamic rendering for this route
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate request
    const validation = validateAvailabilityRequest(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Invalid request parameters",
          details: validation.error.errors,
        },
        { status: 400 }
      );
    }

    const { propertyId, checkIn, checkOut, guests } = validation.data;

    // Get property details
    const { data: property, error: propertyError } = await supabase
      .from("properties")
      .select(
        `
        *,
        host:profiles!properties_host_id_fkey(id, full_name)
      `
      )
      .eq("id", propertyId)
      .eq("is_active", true)
      .single();

    if (propertyError || !property) {
      return NextResponse.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }

    // Check if property can accommodate guests
    if (property.max_guests < guests) {
      return NextResponse.json({
        available: false,
        unavailableDates: [],
        minimumStay: property.minimum_stay || 1,
      } as AvailabilityResponse);
    }

    // Check for booking conflicts
    const { data: conflictingBookings, error: bookingError } = await supabase
      .from("bookings")
      .select("check_in, check_out")
      .eq("property_id", propertyId)
      .in("status", ["confirmed", "pending"])
      .not("check_out", "lte", checkIn)
      .not("check_in", "gte", checkOut);

    if (bookingError) {
      console.error("Booking conflict check error:", bookingError);
      return NextResponse.json(
        { error: "Availability check failed" },
        { status: 500 }
      );
    }

    // Check availability calendar
    const { data: unavailableDates, error: availabilityError } = await supabase
      .from("property_availability")
      .select("date, price_override")
      .eq("property_id", propertyId)
      .gte("date", checkIn)
      .lt("date", checkOut)
      .eq("is_available", false);

    if (availabilityError) {
      console.error("Availability calendar check error:", availabilityError);
      return NextResponse.json(
        { error: "Availability check failed" },
        { status: 500 }
      );
    }

    const hasConflicts =
      (conflictingBookings && conflictingBookings.length > 0) ||
      (unavailableDates && unavailableDates.length > 0);

    if (hasConflicts) {
      const unavailableDatesList = [
        ...(conflictingBookings || []).flatMap((booking) => {
          const dates = [];
          const start = new Date(booking.check_in);
          const end = new Date(booking.check_out);

          for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
            dates.push(d.toISOString().split("T")[0]);
          }
          return dates;
        }),
        ...(unavailableDates || []).map((item) => item.date),
      ];

      return NextResponse.json({
        available: false,
        unavailableDates: Array.from(new Set(unavailableDatesList)).sort(),
        minimumStay: property.minimum_stay || 1,
      } as AvailabilityResponse);
    }

    // Calculate price breakdown using database function
    const { data: priceData, error: priceError } = await supabase.rpc(
      "get_property_price_for_dates",
      {
        property_uuid: propertyId,
        check_in_date: checkIn,
        check_out_date: checkOut,
      }
    );

    if (priceError) {
      console.error("Price calculation error:", priceError);
      // Continue without price breakdown if calculation fails
    }

    let priceBreakdown;
    if (priceData && priceData.length > 0) {
      const price = priceData[0];
      priceBreakdown = {
        totalNights: price.total_nights,
        baseTotal: price.base_total,
        cleaningFee: price.cleaning_fee,
        serviceFee: price.service_fee,
        taxes: 0, // Would be calculated based on location
        totalPrice: price.total_price,
        pricePerNight: price.base_total / price.total_nights,
      };
    } else {
      // Fallback calculation
      const checkInDate = new Date(checkIn);
      const checkOutDate = new Date(checkOut);
      const nights = Math.ceil(
        (checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      const baseTotal = property.price_per_night * nights;
      const cleaningFee = property.cleaning_fee || 0;
      const serviceFee =
        baseTotal * ((property.service_fee_percentage || 0) / 100);
      const totalPrice = baseTotal + cleaningFee + serviceFee;

      priceBreakdown = {
        totalNights: nights,
        baseTotal,
        cleaningFee,
        serviceFee,
        taxes: 0,
        totalPrice,
        pricePerNight: property.price_per_night,
      };
    }

    const response: AvailabilityResponse = {
      available: true,
      unavailableDates: [],
      priceBreakdown,
      minimumStay: property.minimum_stay || 1,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Availability API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const propertyId = searchParams.get("propertyId");
    const checkIn = searchParams.get("checkIn");
    const checkOut = searchParams.get("checkOut");
    const guests = parseInt(searchParams.get("guests") || "1", 10);

    if (!propertyId || !checkIn || !checkOut) {
      return NextResponse.json(
        { error: "Missing required parameters: propertyId, checkIn, checkOut" },
        { status: 400 }
      );
    }

    // Redirect to POST method for consistency
    return NextResponse.json(
      { error: "Use POST method for availability checks" },
      { status: 405 }
    );
  } catch (error) {
    console.error("Availability GET API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
