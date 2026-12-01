"use client";

import { useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon, Users, DollarSign } from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { cn } from "@/lib/utils";
import { Booking, ModificationType } from "@/lib/booking-management";

interface ModificationRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  booking: Booking;
  onSubmit: (
    bookingId: string,
    modificationType: ModificationType,
    requestedData: Record<string, unknown>,
    reason?: string
  ) => Promise<void>;
  loading?: boolean;
}

export function ModificationRequestDialog({
  open,
  onOpenChange,
  booking,
  onSubmit,
  loading = false,
}: ModificationRequestDialogProps) {
  const [modificationType, setModificationType] =
    useState<ModificationType>("date_change");
  const [checkInDate, setCheckInDate] = useState<Date>(
    new Date(booking.checkIn)
  );
  const [checkOutDate, setCheckOutDate] = useState<Date>(
    new Date(booking.checkOut)
  );
  const [guests, setGuests] = useState(booking.guests);
  const [adults, setAdults] = useState(booking.adults);
  const [children, setChildren] = useState(booking.children);
  const [reason, setReason] = useState("");

  const handleSubmit = async () => {
    let requestedData: Record<string, unknown> = {};

    switch (modificationType) {
      case "date_change":
        requestedData = {
          checkIn: checkInDate.toISOString().split("T")[0],
          checkOut: checkOutDate.toISOString().split("T")[0],
        };
        break;
      case "guest_count_change":
        requestedData = {
          guests,
          adults,
          children,
        };
        break;
      case "cancellation":
        requestedData = {};
        break;
      case "early_checkout":
        requestedData = {
          checkOut: checkOutDate.toISOString().split("T")[0],
        };
        break;
      case "late_checkout":
        requestedData = {
          checkOut: checkOutDate.toISOString().split("T")[0],
        };
        break;
    }

    await onSubmit(booking.id, modificationType, requestedData, reason);
    onOpenChange(false);

    // Reset form
    setModificationType("date_change");
    setCheckInDate(new Date(booking.checkIn));
    setCheckOutDate(new Date(booking.checkOut));
    setGuests(booking.guests);
    setAdults(booking.adults);
    setChildren(booking.children);
    setReason("");
  };

  const calculatePriceChange = () => {
    if (modificationType === "date_change") {
      const originalNights = differenceInDays(
        new Date(booking.checkOut),
        new Date(booking.checkIn)
      );
      const newNights = differenceInDays(checkOutDate, checkInDate);
      const nightsDiff = newNights - originalNights;
      const pricePerNight = booking.property?.pricePerNight || 0;
      return nightsDiff * pricePerNight;
    }

    if (modificationType === "guest_count_change") {
      const guestDiff = guests - booking.guests;
      const nights = differenceInDays(
        new Date(booking.checkOut),
        new Date(booking.checkIn)
      );
      return guestDiff > 0 ? guestDiff * 25 * nights : 0; // $25 per additional guest per night
    }

    return 0;
  };

  const priceChange = calculatePriceChange();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Request Booking Modification</DialogTitle>
          <DialogDescription>
            Request changes to your booking for {booking.property?.title}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Modification Type */}
          <div className="space-y-2">
            <Label htmlFor="modification-type">Modification Type</Label>
            <Select
              value={modificationType}
              onValueChange={(value) =>
                setModificationType(value as ModificationType)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select modification type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date_change">Change Dates</SelectItem>
                <SelectItem value="guest_count_change">
                  Change Guest Count
                </SelectItem>
                <SelectItem value="early_checkout">Early Check-out</SelectItem>
                <SelectItem value="late_checkout">Late Check-out</SelectItem>
                <SelectItem value="cancellation">Cancel Booking</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Date Change Fields */}
          {(modificationType === "date_change" ||
            modificationType === "early_checkout" ||
            modificationType === "late_checkout") && (
            <div className="space-y-4">
              {modificationType === "date_change" && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Check-in Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !checkInDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {checkInDate ? (
                            format(checkInDate, "PPP")
                          ) : (
                            <span>Pick a date</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={checkInDate}
                          onSelect={(date) => date && setCheckInDate(date)}
                          disabled={(date) => date < new Date()}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="space-y-2">
                    <Label>Check-out Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !checkOutDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {checkOutDate ? (
                            format(checkOutDate, "PPP")
                          ) : (
                            <span>Pick a date</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={checkOutDate}
                          onSelect={(date) => date && setCheckOutDate(date)}
                          disabled={(date) => date <= checkInDate}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              )}

              {(modificationType === "early_checkout" ||
                modificationType === "late_checkout") && (
                <div className="space-y-2">
                  <Label>New Check-out Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !checkOutDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {checkOutDate ? (
                          format(checkOutDate, "PPP")
                        ) : (
                          <span>Pick a date</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={checkOutDate}
                        onSelect={(date) => date && setCheckOutDate(date)}
                        disabled={(date) => {
                          const originalCheckOut = new Date(booking.checkOut);
                          if (modificationType === "early_checkout") {
                            return (
                              date >= originalCheckOut ||
                              date <= new Date(booking.checkIn)
                            );
                          } else {
                            return date <= originalCheckOut;
                          }
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              )}
            </div>
          )}

          {/* Guest Count Change Fields */}
          {modificationType === "guest_count_change" && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="guests">Total Guests</Label>
                  <div className="flex items-center space-x-2">
                    <Users className="h-4 w-4 text-gray-500" />
                    <Input
                      id="guests"
                      type="number"
                      min="1"
                      max={booking.property?.maxGuests || 10}
                      value={guests}
                      onChange={(e) => {
                        const newGuests = parseInt(e.target.value);
                        setGuests(newGuests);
                        // Adjust adults if needed
                        if (adults > newGuests) {
                          setAdults(newGuests);
                        }
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="adults">Adults</Label>
                  <Input
                    id="adults"
                    type="number"
                    min="1"
                    max={guests}
                    value={adults}
                    onChange={(e) => setAdults(parseInt(e.target.value))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="children">Children</Label>
                  <Input
                    id="children"
                    type="number"
                    min="0"
                    max={guests - adults}
                    value={children}
                    onChange={(e) => setChildren(parseInt(e.target.value))}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Price Change Display */}
          {priceChange !== 0 && (
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-sm font-medium">Price Adjustment:</span>
              <div className="flex items-center">
                <DollarSign className="h-4 w-4 mr-1" />
                <span
                  className={cn(
                    "font-semibold",
                    priceChange > 0 ? "text-red-600" : "text-green-600"
                  )}
                >
                  {priceChange > 0 ? "+" : ""}
                  {priceChange}
                </span>
              </div>
            </div>
          )}

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">Reason for Modification</Label>
            <Textarea
              id="reason"
              placeholder="Please explain why you need to make this change..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="min-h-[80px]"
            />
          </div>

          {modificationType === "cancellation" && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-800">
                <strong>Cancellation Policy:</strong> Refund amount will depend
                on how far in advance you cancel. You may be eligible for a
                partial refund based on the property&apos;s cancellation policy.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading || !reason.trim()}>
            {loading ? "Submitting..." : "Submit Request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
