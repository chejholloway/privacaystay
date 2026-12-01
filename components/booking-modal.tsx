"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Property } from "@/types";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { PriceCalculator } from "@/components/price-calculator";
import { useToast } from "@/hooks/use-toast";
import { differenceInDays, format } from "date-fns";

interface BookingModalProps {
  property: Property;
  open: boolean;
  onClose: () => void;
}

export function BookingModal({ property, open, onClose }: BookingModalProps) {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [checkIn, setCheckIn] = useState<Date>();
  const [checkOut, setCheckOut] = useState<Date>();
  const [guests, setGuests] = useState(1);
  const [specialRequests, setSpecialRequests] = useState("");
  const [loading, setLoading] = useState(false);
  const [priceBreakdown, setPriceBreakdown] = useState<{
    total?: number;
  } | null>(null);

  const nights = checkIn && checkOut ? differenceInDays(checkOut, checkIn) : 0;
  const totalPrice = priceBreakdown?.total || nights * property.price_per_night;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!checkIn || !checkOut) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please select check-in and check-out dates",
      });
      return;
    }

    if (checkOut <= checkIn) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Check-out date must be after check-in date",
      });
      return;
    }

    if (guests > property.max_guests) {
      toast({
        variant: "destructive",
        title: "Error",
        description: `This property can accommodate a maximum of ${property.max_guests} guests`,
      });
      return;
    }

    setLoading(true);

    try {
      const { data: existingBookings } = await supabase
        .from("bookings")
        .select("*")
        .eq("property_id", property.id)
        .in("status", ["pending", "confirmed"])
        .or(
          `check_in.lte.${checkOut.toISOString().split("T")[0]},check_out.gte.${checkIn.toISOString().split("T")[0]}`
        );

      if (existingBookings && existingBookings.length > 0) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "This property is not available for the selected dates",
        });
        setLoading(false);
        return;
      }

      const { error } = await supabase.from("bookings").insert({
        property_id: property.id,
        guest_id: user!.id,
        check_in: checkIn.toISOString().split("T")[0],
        check_out: checkOut.toISOString().split("T")[0],
        guests,
        total_price: totalPrice,
        special_requests: specialRequests || null,
        status: "pending",
      });

      if (error) {
        throw error;
      }

      toast({
        title: "Success",
        description: "Your booking request has been submitted",
      });

      onClose();
      router.push("/bookings");
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to create booking",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Reserve {property.title}</DialogTitle>
          <DialogDescription>
            ${property.price_per_night} per night
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Check-in</Label>
              <Calendar
                mode="single"
                selected={checkIn}
                onSelect={setCheckIn}
                disabled={(date) => date < new Date()}
                className="rounded-md border"
              />
            </div>
            <div className="space-y-2">
              <Label>Check-out</Label>
              <Calendar
                mode="single"
                selected={checkOut}
                onSelect={setCheckOut}
                disabled={(date) => !checkIn || date <= checkIn}
                className="rounded-md border"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="guests">Number of Guests</Label>
            <Input
              id="guests"
              type="number"
              min={1}
              max={property.max_guests}
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              required
            />
            <p className="text-sm text-slate-500">
              Maximum {property.max_guests} guests
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="specialRequests">Special Requests (Optional)</Label>
            <Textarea
              id="specialRequests"
              placeholder="Any special requests or questions for the host..."
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              rows={3}
            />
          </div>

          {checkIn && checkOut && (
            <PriceCalculator
              property={property}
              checkIn={format(checkIn, "yyyy-MM-dd")}
              checkOut={format(checkOut, "yyyy-MM-dd")}
              guests={guests}
              onPriceChange={setPriceBreakdown}
              showDetailedBreakdown={false}
            />
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !checkIn || !checkOut}>
              {loading ? "Processing..." : "Request Booking"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
