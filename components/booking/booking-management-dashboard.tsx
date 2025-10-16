"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Calendar,
  Clock,
  Users,
  DollarSign,
  MessageSquare,
  Settings,
} from "lucide-react";
import { useBookingManagement } from "@/hooks/use-booking-management";
import { BookingCard } from "./booking-card";
import { ModificationRequestDialog } from "./modification-request-dialog";
import { BookingModifications } from "./booking-modifications";
import { format } from "date-fns";

interface BookingManagementDashboardProps {
  userId: string;
  userRole: "host" | "guest";
}

export function BookingManagementDashboard({
  userId,
  userRole,
}: BookingManagementDashboardProps) {
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(
    null
  );
  const [showModificationDialog, setShowModificationDialog] = useState(false);

  const {
    bookings,
    modifications,
    loading,
    modifying,
    error,
    loadModifications,
    requestModification,
    respondToModification,
    cancelBooking,
    sendCheckInInstructions,
    processCheckOut,
    refresh,
  } = useBookingManagement({ userId });

  const handleBookingSelect = (bookingId: string) => {
    setSelectedBookingId(bookingId);
    loadModifications(bookingId);
  };

  const handleModificationRequest = () => {
    setShowModificationDialog(true);
  };

  const selectedBooking = bookings.find((b) => b.id === selectedBookingId);

  // Filter bookings by status
  const upcomingBookings = bookings.filter(
    (b) =>
      ["confirmed", "pending"].includes(b.status) &&
      new Date(b.checkIn) > new Date()
  );

  const currentBookings = bookings.filter(
    (b) =>
      b.status === "checked_in" ||
      (b.status === "confirmed" &&
        new Date(b.checkIn) <= new Date() &&
        new Date(b.checkOut) > new Date())
  );

  const pastBookings = bookings.filter(
    (b) =>
      ["checked_out", "completed"].includes(b.status) ||
      (new Date(b.checkOut) <= new Date() && !["cancelled"].includes(b.status))
  );

  const cancelledBookings = bookings.filter((b) => b.status === "cancelled");

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-red-600">
            <p>Error loading bookings: {error}</p>
            <Button onClick={refresh} className="mt-4">
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-blue-600" />
              <div>
                <p className="text-sm font-medium text-gray-600">Upcoming</p>
                <p className="text-2xl font-bold">{upcomingBookings.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-green-600" />
              <div>
                <p className="text-sm font-medium text-gray-600">Current</p>
                <p className="text-2xl font-bold">{currentBookings.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-purple-600" />
              <div>
                <p className="text-sm font-medium text-gray-600">Completed</p>
                <p className="text-2xl font-bold">{pastBookings.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <DollarSign className="h-4 w-4 text-orange-600" />
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Total Revenue
                </p>
                <p className="text-2xl font-bold">
                  $
                  {bookings
                    .reduce(
                      (sum, b) =>
                        sum + (b.status !== "cancelled" ? b.totalPrice : 0),
                      0
                    )
                    .toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bookings List */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Bookings</CardTitle>
              <CardDescription>
                Manage your{" "}
                {userRole === "host" ? "property bookings" : "reservations"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="upcoming" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="upcoming">
                    Upcoming ({upcomingBookings.length})
                  </TabsTrigger>
                  <TabsTrigger value="current">
                    Current ({currentBookings.length})
                  </TabsTrigger>
                  <TabsTrigger value="past">
                    Past ({pastBookings.length})
                  </TabsTrigger>
                  <TabsTrigger value="cancelled">
                    Cancelled ({cancelledBookings.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="upcoming" className="space-y-4">
                  {upcomingBookings.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      userRole={userRole}
                      isSelected={selectedBookingId === booking.id}
                      onSelect={() => handleBookingSelect(booking.id)}
                      onModificationRequest={handleModificationRequest}
                      onSendCheckIn={() => sendCheckInInstructions(booking.id)}
                      onCancel={(reason: string) =>
                        cancelBooking(booking.id, reason)
                      }
                    />
                  ))}
                  {upcomingBookings.length === 0 && (
                    <p className="text-center text-gray-500 py-8">
                      No upcoming bookings
                    </p>
                  )}
                </TabsContent>

                <TabsContent value="current" className="space-y-4">
                  {currentBookings.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      userRole={userRole}
                      isSelected={selectedBookingId === booking.id}
                      onSelect={() => handleBookingSelect(booking.id)}
                      onProcessCheckOut={() => processCheckOut(booking.id)}
                    />
                  ))}
                  {currentBookings.length === 0 && (
                    <p className="text-center text-gray-500 py-8">
                      No current bookings
                    </p>
                  )}
                </TabsContent>

                <TabsContent value="past" className="space-y-4">
                  {pastBookings.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      userRole={userRole}
                      isSelected={selectedBookingId === booking.id}
                      onSelect={() => handleBookingSelect(booking.id)}
                    />
                  ))}
                  {pastBookings.length === 0 && (
                    <p className="text-center text-gray-500 py-8">
                      No past bookings
                    </p>
                  )}
                </TabsContent>

                <TabsContent value="cancelled" className="space-y-4">
                  {cancelledBookings.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      userRole={userRole}
                      isSelected={selectedBookingId === booking.id}
                      onSelect={() => handleBookingSelect(booking.id)}
                    />
                  ))}
                  {cancelledBookings.length === 0 && (
                    <p className="text-center text-gray-500 py-8">
                      No cancelled bookings
                    </p>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {/* Booking Details & Modifications */}
        <div>
          {selectedBooking ? (
            <div className="space-y-4">
              {/* Booking Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    Booking Details
                    <Badge
                      variant={
                        selectedBooking.status === "confirmed"
                          ? "default"
                          : selectedBooking.status === "checked_in"
                            ? "secondary"
                            : selectedBooking.status === "cancelled"
                              ? "destructive"
                              : "outline"
                      }
                    >
                      {selectedBooking.status.replace("_", " ")}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h4 className="font-medium">
                      {selectedBooking.property?.title}
                    </h4>
                    <p className="text-sm text-gray-600">
                      {selectedBooking.property?.address}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="font-medium">Check-in</p>
                      <p>
                        {format(
                          new Date(selectedBooking.checkIn),
                          "MMM d, yyyy"
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="font-medium">Check-out</p>
                      <p>
                        {format(
                          new Date(selectedBooking.checkOut),
                          "MMM d, yyyy"
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="font-medium">Guests</p>
                      <p>{selectedBooking.guests} guests</p>
                    </div>
                    <div>
                      <p className="font-medium">Total</p>
                      <p className="font-semibold">
                        ${selectedBooking.totalPrice}
                      </p>
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        /* Open messaging */
                      }}
                      className="flex-1"
                    >
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Message
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleModificationRequest}
                      className="flex-1"
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      Modify
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Modifications */}
              <BookingModifications
                modifications={modifications}
                userRole={userRole}
                userId={userId}
                onRespond={respondToModification}
                loading={modifying}
              />
            </div>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center text-gray-500">
                  <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Select a booking to view details</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Modification Request Dialog */}
      {selectedBooking && (
        <ModificationRequestDialog
          open={showModificationDialog}
          onOpenChange={setShowModificationDialog}
          booking={selectedBooking}
          onSubmit={requestModification}
          loading={modifying}
        />
      )}
    </div>
  );
}
