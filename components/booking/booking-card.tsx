"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  Users,
  DollarSign,
  MapPin,
  Send,
  LogOut,
  X,
  Settings,
} from "lucide-react";
import { Booking } from "@/lib/booking-management";
import { format, differenceInDays } from "date-fns";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";

interface BookingCardProps {
  booking: Booking;
  userRole: "host" | "guest";
  isSelected?: boolean;
  onSelect?: () => void;
  onModificationRequest?: () => void;
  onSendCheckIn?: () => void;
  onProcessCheckOut?: () => void;
  onCancel?: (reason: string) => void;
}

export function BookingCard({
  booking,
  userRole,
  isSelected = false,
  onSelect,
  onModificationRequest,
  onSendCheckIn,
  onProcessCheckOut,
  onCancel,
}: BookingCardProps) {
  const [cancelReason, setCancelReason] = useState("");

  const nights = differenceInDays(
    new Date(booking.checkOut),
    new Date(booking.checkIn)
  );
  const isUpcoming = new Date(booking.checkIn) > new Date();
  const isCurrent =
    new Date(booking.checkIn) <= new Date() &&
    new Date(booking.checkOut) > new Date();
  const canModify =
    ["confirmed", "pending"].includes(booking.status) && isUpcoming;
  const canCancel =
    ["confirmed", "pending"].includes(booking.status) && isUpcoming;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
        return "default";
      case "pending":
        return "secondary";
      case "checked_in":
        return "secondary";
      case "checked_out":
        return "outline";
      case "completed":
        return "outline";
      case "cancelled":
        return "destructive";
      default:
        return "outline";
    }
  };

  const handleCancelBooking = () => {
    if (onCancel && cancelReason.trim()) {
      onCancel(cancelReason.trim());
      setCancelReason("");
    }
  };

  return (
    <Card
      role="button"
      tabIndex={0}
      aria-label={`Booking for ${booking.property?.title ?? "property"}`}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect?.();
        }
      }}
      className={`cursor-pointer transition-all hover:shadow-md ${
        isSelected ? "ring-2 ring-blue-500 shadow-md" : ""
      }`}
      onClick={onSelect}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="font-semibold text-lg">{booking.property?.title}</h3>
            <div className="flex items-center text-sm text-gray-600 mt-1">
              <MapPin className="h-4 w-4 mr-1" />
              {booking.property?.address}
            </div>
          </div>
          <Badge variant={getStatusColor(booking.status)}>
            {booking.status.replace("_", " ")}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="flex items-center text-sm">
            <Calendar className="h-4 w-4 mr-2 text-gray-500" />
            <div>
              <p className="font-medium">
                {format(new Date(booking.checkIn), "MMM d")} -{" "}
                {format(new Date(booking.checkOut), "MMM d")}
              </p>
              <p className="text-gray-600">
                {nights} night{nights !== 1 ? "s" : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center text-sm">
            <Users className="h-4 w-4 mr-2 text-gray-500" />
            <div>
              <p className="font-medium">
                {booking.guests} guest{booking.guests !== 1 ? "s" : ""}
              </p>
              <p className="text-gray-600">
                {booking.adults} adult{booking.adults !== 1 ? "s" : ""}
                {booking.children > 0 &&
                  `, ${booking.children} child${booking.children !== 1 ? "ren" : ""}`}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center text-sm">
            <DollarSign className="h-4 w-4 mr-1 text-gray-500" />
            <span className="font-semibold">
              ${booking.totalPrice.toLocaleString()}
            </span>
            <span className="text-gray-600 ml-1">total</span>
          </div>

          {userRole === "host" ? (
            <div className="text-sm text-gray-600">
              Guest: {booking.guest?.full_name}
            </div>
          ) : (
            <div className="text-sm text-gray-600">
              Host: {booking.host?.full_name}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2">
          {canModify && onModificationRequest && (
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                onModificationRequest();
              }}
            >
              <Settings className="h-4 w-4 mr-2" />
              Modify
            </Button>
          )}

          {userRole === "host" &&
            booking.status === "confirmed" &&
            isUpcoming &&
            onSendCheckIn && (
              <Button
                size="sm"
                variant="outline"
                onClick={(e) => {
                  e.stopPropagation();
                  onSendCheckIn();
                }}
              >
                <Send className="h-4 w-4 mr-2" />
                Send Check-in
              </Button>
            )}

          {userRole === "host" && isCurrent && onProcessCheckOut && (
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                onProcessCheckOut();
              }}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Check Out
            </Button>
          )}

          {canCancel && onCancel && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-red-600 hover:text-red-700"
                  onClick={(e: React.MouseEvent) => e.stopPropagation()}
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent
                onClick={(e: React.MouseEvent) => e.stopPropagation()}
              >
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel Booking</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to cancel this booking? This action
                    cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>

                <div className="py-4">
                  <label
                    htmlFor="cancel-reason"
                    className="text-sm font-medium mb-2 block"
                  >
                    Reason for cancellation (required)
                  </label>
                  <Textarea
                    id="cancel-reason"
                    placeholder="Please provide a reason for cancelling this booking..."
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="min-h-[80px]"
                  />
                </div>

                <AlertDialogFooter>
                  <AlertDialogCancel onClick={() => setCancelReason("")}>
                    Keep Booking
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleCancelBooking}
                    disabled={!cancelReason.trim()}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    Cancel Booking
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

        {booking.specialRequests && (
          <div className="mt-3 p-3 bg-gray-50 rounded-lg">
            <p className="text-sm font-medium text-gray-700 mb-1">
              Special Requests:
            </p>
            <p className="text-sm text-gray-600">{booking.specialRequests}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
