"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/contexts/auth-context";
import { supabase } from "@/lib/supabase";
import { Property } from "@/types";
import { AvailabilityCalendar } from "@/components/availability-calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CalendarIcon,
  TrendingUp,
  DollarSign,
  Users,
  Clock,
  BarChart3,
  Calendar as CalendarLucide,
} from "lucide-react";
import { useAvailabilityManagement } from "@/hooks/use-availability-management";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

// Shape of upcoming bookings returned by useAvailabilityManagement
// (normalized to snake_case fields, with an optional guest profile).
interface UpcomingBooking {
  id: string;
  status: string;
  check_in: string;
  check_out: string;
  guests: number;
  total_price: number;
  guest?: { full_name?: string | null } | null;
}

export default function HostCalendarPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const {
    stats,
    upcomingBookings,
    loading: availabilityLoading,
    error,
    refresh,
  } = useAvailabilityManagement({
    propertyId: selectedPropertyId,
    autoLoad: true,
  });

  useEffect(() => {
    if (user && !user.is_host) {
      router.push("/profile");
    } else if (user) {
      loadProperties();
    }
  }, [user, router]);

  async function loadProperties() {
    try {
      const { data, error } = await supabase
        .from("properties")
        .select("*")
        .eq("host_id", user!.id)
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      setProperties(data as Property[]);

      // Auto-select first property if available
      if (data && data.length > 0 && !selectedPropertyId) {
        setSelectedPropertyId(data[0].id);
      }
    } catch (error) {
      // Error: "Error loading properties:", error
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load properties",
      });
    } finally {
      setLoading(false);
    }
  }

  const selectedProperty = properties.find((p) => p.id === selectedPropertyId);

  if (!user?.is_host) {
    return null;
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-slate-200 rounded w-64"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-slate-200 rounded"></div>
            ))}
          </div>
          <div className="h-96 bg-slate-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (properties.length === 0) {
    return (
      <ProtectedRoute>
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-12">
            <CalendarLucide className="mx-auto h-12 w-12 text-slate-400 mb-4" />
            <h2 className="text-2xl font-bold mb-2">No Properties Found</h2>
            <p className="text-slate-600 mb-6">
              You need to have active properties to manage availability.
            </p>
            <Button onClick={() => router.push("/host/properties")}>
              Manage Properties
            </Button>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="bg-slate-50 min-h-screen">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-8">
            <div>
              <h1 className="text-4xl font-bold mb-2">Availability Calendar</h1>
              <p className="text-slate-600">
                Manage your property availability, pricing, and bookings
              </p>
            </div>

            {properties.length > 1 && (
              <Select
                value={selectedPropertyId}
                onValueChange={setSelectedPropertyId}
              >
                <SelectTrigger className="w-64">
                  <SelectValue placeholder="Select property" />
                </SelectTrigger>
                <SelectContent>
                  {properties.map((property) => (
                    <SelectItem key={property.id} value={property.id}>
                      {property.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {selectedProperty && (
            <>
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-600">
                          Occupancy Rate
                        </p>
                        <p className="text-2xl font-bold">
                          {stats ? `${stats.occupancy_rate}%` : "--"}
                        </p>
                      </div>
                      <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <TrendingUp className="h-4 w-4 text-blue-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-600">
                          Available Days
                        </p>
                        <p className="text-2xl font-bold">
                          {stats ? stats.available_days : "--"}
                        </p>
                      </div>
                      <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                        <CalendarIcon className="h-4 w-4 text-green-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-600">
                          Booked Days
                        </p>
                        <p className="text-2xl font-bold">
                          {stats ? stats.booked_days : "--"}
                        </p>
                      </div>
                      <div className="h-8 w-8 bg-purple-100 rounded-full flex items-center justify-center">
                        <Users className="h-4 w-4 text-purple-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-600">
                          Custom Pricing
                        </p>
                        <p className="text-2xl font-bold">
                          {stats ? stats.custom_price_days : "--"}
                        </p>
                      </div>
                      <div className="h-8 w-8 bg-yellow-100 rounded-full flex items-center justify-center">
                        <DollarSign className="h-4 w-4 text-yellow-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Tabs defaultValue="calendar" className="space-y-6">
                <TabsList>
                  <TabsTrigger value="calendar">Calendar View</TabsTrigger>
                  <TabsTrigger value="bookings">Upcoming Bookings</TabsTrigger>
                  <TabsTrigger value="analytics">Analytics</TabsTrigger>
                </TabsList>

                <TabsContent value="calendar" className="space-y-6">
                  <AvailabilityCalendar
                    propertyId={selectedPropertyId}
                    properties={[selectedProperty]}
                  />
                </TabsContent>

                <TabsContent value="bookings" className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Upcoming Bookings</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {upcomingBookings.length === 0 ? (
                        <div className="text-center py-8">
                          <Clock className="mx-auto h-8 w-8 text-slate-400 mb-2" />
                          <p className="text-slate-600">No upcoming bookings</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {(upcomingBookings as UpcomingBooking[]).map(
                            (booking) => (
                              <div
                                key={booking.id}
                                className="flex items-center justify-between p-4 border rounded-lg"
                              >
                                <div className="flex-1">
                                  <div className="flex items-center gap-3 mb-2">
                                    <h4 className="font-semibold">
                                      {booking.guest?.full_name || "Guest"}
                                    </h4>
                                    <Badge
                                      variant={
                                        booking.status === "confirmed"
                                          ? "default"
                                          : "secondary"
                                      }
                                    >
                                      {booking.status}
                                    </Badge>
                                  </div>
                                  <p className="text-sm text-slate-600">
                                    {format(
                                      new Date(booking.check_in),
                                      "MMM d"
                                    )}{" "}
                                    -{" "}
                                    {format(
                                      new Date(booking.check_out),
                                      "MMM d, yyyy"
                                    )}
                                  </p>
                                  <p className="text-sm text-slate-500">
                                    {booking.guests} guest
                                    {booking.guests !== 1 ? "s" : ""} • $
                                    {booking.total_price}
                                  </p>
                                </div>
                                <Button variant="outline" size="sm">
                                  View Details
                                </Button>
                              </div>
                            )
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="analytics" className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card>
                      <CardHeader>
                        <CardTitle>Availability Overview</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {stats ? (
                          <div className="space-y-4">
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-slate-600">
                                Total Days
                              </span>
                              <span className="font-semibold">
                                {stats.total_days}
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-slate-600">
                                Available
                              </span>
                              <span className="font-semibold text-green-600">
                                {stats.available_days}
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-slate-600">
                                Booked
                              </span>
                              <span className="font-semibold text-blue-600">
                                {stats.booked_days}
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-slate-600">
                                Blocked
                              </span>
                              <span className="font-semibold text-red-600">
                                {stats.blocked_days}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-8">
                            <BarChart3 className="mx-auto h-8 w-8 text-slate-400 mb-2" />
                            <p className="text-slate-600">
                              Loading analytics...
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Performance Insights</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {stats && stats.occupancy_rate < 30 && (
                            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                              <p className="text-sm text-yellow-800">
                                💡 Your occupancy rate is low. Consider
                                adjusting pricing or improving your listing.
                              </p>
                            </div>
                          )}

                          {stats &&
                            stats.blocked_days > stats.available_days && (
                              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                <p className="text-sm text-blue-800">
                                  📅 You have many blocked dates. Consider
                                  opening more availability.
                                </p>
                              </div>
                            )}

                          {stats && stats.custom_price_days === 0 && (
                            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                              <p className="text-sm text-green-800">
                                💰 Consider setting custom pricing for peak
                                dates and holidays.
                              </p>
                            </div>
                          )}

                          {stats && stats.occupancy_rate >= 70 && (
                            <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                              <p className="text-sm text-purple-800">
                                🎉 Great job! Your property has high occupancy.
                              </p>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>
              </Tabs>
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
