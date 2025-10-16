"use client";

import React, { useState, useEffect } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PricingModal } from "@/components/pricing-modal";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Lock,
  Unlock,
  Settings,
} from "lucide-react";
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameDay,
  isBefore,
} from "date-fns";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";
import {
  MockAvailabilityService,
  shouldUseMockData,
} from "@/lib/mock-availability";
import { Property } from "@/types";

interface AvailabilityDay {
  date: Date;
  dateStr: string;
  isAvailable: boolean;
  priceOverride?: number;
  minimumStay: number;
  hasBooking: boolean;
  bookingStatus?: "confirmed" | "pending" | "cancelled";
  isToday: boolean;
  isCurrentMonth: boolean;
}

interface AvailabilityCalendarProps {
  propertyId?: string;
  properties?: Property[];
  onDateSelect?: (date: Date, day: AvailabilityDay) => void;
  className?: string;
}

interface DateRangeSelection {
  start: Date | null;
  end: Date | null;
}

export function AvailabilityCalendar({
  propertyId,
  properties = [],
  onDateSelect,
  className,
}: AvailabilityCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedProperty, setSelectedProperty] = useState<string>(
    propertyId || ""
  );
  const [availabilityData, setAvailabilityData] = useState<
    Record<string, AvailabilityDay>
  >({});
  const [loading, setLoading] = useState(false);
  const [selectedRange, setSelectedRange] = useState<DateRangeSelection>({
    start: null,
    end: null,
  });
  const [bulkEditMode, setBulkEditMode] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [editingDate, setEditingDate] = useState<Date | null>(null);
  const [editForm, setEditForm] = useState({
    isAvailable: true,
    priceOverride: "",
    minimumStay: 1,
  });
  const [propertyBasePrice, setPropertyBasePrice] = useState<number>(0);
  const { toast } = useToast();

  // Load availability data when property or month changes
  useEffect(() => {
    if (selectedProperty) {
      loadAvailabilityData();
    }
  }, [selectedProperty, currentMonth]);

  const loadAvailabilityData = async () => {
    if (!selectedProperty) {
      return;
    }

    setLoading(true);
    try {
      const startDate = startOfMonth(currentMonth);
      const endDate = endOfMonth(addMonths(currentMonth, 1)); // Load current and next month

      if (shouldUseMockData()) {
        // Use mock data
        const mockData = MockAvailabilityService.getMockAvailability(
          selectedProperty,
          startDate,
          endDate
        );
        setPropertyBasePrice(150); // Mock base price

        const availabilityMap: Record<string, AvailabilityDay> = {};
        mockData.forEach((mockDay) => {
          const date = new Date(mockDay.date);
          availabilityMap[mockDay.date] = {
            date,
            dateStr: mockDay.date,
            isAvailable: mockDay.isAvailable,
            priceOverride: mockDay.priceOverride,
            minimumStay: mockDay.minimumStay,
            hasBooking: mockDay.hasBooking,
            bookingStatus: mockDay.bookingStatus as any,
            isToday: isSameDay(date, new Date()),
            isCurrentMonth: date.getMonth() === currentMonth.getMonth(),
          };
        });

        setAvailabilityData(availabilityMap);
      } else {
        // Use real data
        // Get availability data
        const { data: availabilityRecords, error: availabilityError } =
          await supabase
            .from("property_availability")
            .select("*")
            .eq("property_id", selectedProperty)
            .gte("date", format(startDate, "yyyy-MM-dd"))
            .lte("date", format(endDate, "yyyy-MM-dd"));

        if (availabilityError) {
          throw availabilityError;
        }

        // Get booking data
        const { data: bookings, error: bookingError } = await supabase
          .from("bookings")
          .select("check_in, check_out, status")
          .eq("property_id", selectedProperty)
          .in("status", ["confirmed", "pending"])
          .gte("check_out", format(startDate, "yyyy-MM-dd"))
          .lte("check_in", format(endDate, "yyyy-MM-dd"));

        if (bookingError) {
          throw bookingError;
        }

        // Get property default settings
        const { data: property, error: propertyError } = await supabase
          .from("properties")
          .select("minimum_stay, price_per_night, base_price")
          .eq("id", selectedProperty)
          .single();

        if (propertyError) {
          throw propertyError;
        }

        // Set base price for pricing modal
        setPropertyBasePrice(
          property?.base_price || property?.price_per_night || 0
        );

        // Create availability map
        const availabilityMap: Record<string, AvailabilityDay> = {};
        const allDates = eachDayOfInterval({ start: startDate, end: endDate });

        allDates.forEach((date) => {
          const dateStr = format(date, "yyyy-MM-dd");
          const availabilityRecord = availabilityRecords?.find(
            (r) => r.date === dateStr
          );

          // Check if date has booking
          const hasBooking = bookings?.some((booking) => {
            const checkIn = new Date(booking.check_in);
            const checkOut = new Date(booking.check_out);
            return date >= checkIn && date < checkOut;
          });

          const bookingForDate = bookings?.find((booking) => {
            const checkIn = new Date(booking.check_in);
            const checkOut = new Date(booking.check_out);
            return date >= checkIn && date < checkOut;
          });

          availabilityMap[dateStr] = {
            date,
            dateStr,
            isAvailable: availabilityRecord?.is_available ?? true,
            priceOverride: availabilityRecord?.price_override || undefined,
            minimumStay:
              availabilityRecord?.minimum_stay || property?.minimum_stay || 1,
            hasBooking: !!hasBooking,
            bookingStatus: bookingForDate?.status as any,
            isToday: isSameDay(date, new Date()),
            isCurrentMonth: date.getMonth() === currentMonth.getMonth(),
          };
        });

        setAvailabilityData(availabilityMap);
      }
    } catch (error) {
      console.error("Error loading availability data:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load availability data",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDateClick = (date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    const dayData = availabilityData[dateStr];

    if (!dayData) {
      return;
    }

    if (bulkEditMode) {
      // Handle range selection for bulk edit
      if (!selectedRange.start) {
        setSelectedRange({ start: date, end: null });
      } else if (!selectedRange.end) {
        if (isBefore(date, selectedRange.start)) {
          setSelectedRange({ start: date, end: selectedRange.start });
        } else {
          setSelectedRange({ start: selectedRange.start, end: date });
        }
      } else {
        // Start new selection
        setSelectedRange({ start: date, end: null });
      }
    } else {
      // Single date edit
      setEditingDate(date);
      setEditForm({
        isAvailable: dayData.isAvailable,
        priceOverride: dayData.priceOverride?.toString() || "",
        minimumStay: dayData.minimumStay,
      });
      setShowEditDialog(true);
    }

    onDateSelect?.(date, dayData);
  };

  const handleSaveSingleDate = async () => {
    if (!editingDate || !selectedProperty) {
      return;
    }

    try {
      if (shouldUseMockData()) {
        // Mock update - just show success message
        toast({
          title: "Success",
          description: "Availability updated successfully (Demo Mode)",
        });
      } else {
        const dateStr = format(editingDate, "yyyy-MM-dd");
        const updateData = {
          property_id: selectedProperty,
          date: dateStr,
          is_available: editForm.isAvailable,
          price_override: editForm.priceOverride
            ? parseFloat(editForm.priceOverride)
            : null,
          minimum_stay: editForm.minimumStay,
        };

        const { error } = await supabase
          .from("property_availability")
          .upsert(updateData, { onConflict: "property_id,date" });

        if (error) {
          throw error;
        }

        toast({
          title: "Success",
          description: "Availability updated successfully",
        });
      }

      setShowEditDialog(false);
      setEditingDate(null);
      loadAvailabilityData();
    } catch (error) {
      console.error("Error updating availability:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update availability",
      });
    }
  };

  const handleBulkUpdate = async (action: "block" | "unblock" | "price") => {
    if (!selectedRange.start || !selectedRange.end || !selectedProperty) {
      return;
    }

    try {
      const dates = eachDayOfInterval({
        start: selectedRange.start,
        end: selectedRange.end,
      });

      if (shouldUseMockData()) {
        // Mock update - just show success message
        toast({
          title: "Success",
          description: `${dates.length} dates updated successfully (Demo Mode)`,
        });
      } else {
        const updates = dates.map((date) => ({
          property_id: selectedProperty,
          date: format(date, "yyyy-MM-dd"),
          is_available: action === "unblock",
          minimum_stay: 1,
        }));

        const { error } = await supabase
          .from("property_availability")
          .upsert(updates, { onConflict: "property_id,date" });

        if (error) {
          throw error;
        }

        toast({
          title: "Success",
          description: `${dates.length} dates updated successfully`,
        });
      }

      setSelectedRange({ start: null, end: null });
      setBulkEditMode(false);
      loadAvailabilityData();
    } catch (error) {
      console.error("Error bulk updating availability:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update availability",
      });
    }
  };

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold">Availability Calendar</h2>
          {properties.length > 1 && (
            <Select
              value={selectedProperty}
              onValueChange={setSelectedProperty}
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

        <div className="flex items-center gap-2">
          <Button
            variant={bulkEditMode ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setBulkEditMode(!bulkEditMode);
              setSelectedRange({ start: null, end: null });
            }}
          >
            <Settings className="w-4 h-4 mr-2" />
            Bulk Edit
          </Button>
        </div>
      </div>

      {/* Legend */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-100 border border-blue-200 rounded"></div>
              <span>Booked</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-100 border border-red-200 rounded flex items-center justify-center">
                <Lock className="w-2 h-2" />
              </div>
              <span>Blocked</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-100 border border-green-200 rounded flex items-center justify-center">
                <DollarSign className="w-2 h-2" />
              </div>
              <span>Custom Price</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-white border-2 border-primary rounded"></div>
              <span>Today</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Edit Controls */}
      {bulkEditMode && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Bulk Edit Mode</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Click and drag to select a date range, then choose an action
              below.
            </p>

            {selectedRange.start && selectedRange.end && (
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium">
                  Selected: {format(selectedRange.start, "MMM d")} -{" "}
                  {format(selectedRange.end, "MMM d")}
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleBulkUpdate("block")}
                  >
                    <Lock className="w-4 h-4 mr-2" />
                    Block Dates
                  </Button>
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => handleBulkUpdate("unblock")}
                  >
                    <Unlock className="w-4 h-4 mr-2" />
                    Unblock Dates
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowPricingModal(true)}
                    disabled={!selectedRange.start || !selectedRange.end}
                  >
                    <DollarSign className="w-4 h-4 mr-2" />
                    Set Price
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Calendar */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">
              {format(currentMonth, "MMMM yyyy")}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentMonth(new Date())}
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <Calendar
              mode="single"
              month={currentMonth}
              onMonthChange={setCurrentMonth}
              className="w-full"
              classNames={{
                day: "h-12 w-12 p-0 font-normal aria-selected:opacity-100",
                day_selected:
                  "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
              }}
              modifiers={{
                booked: (date) => {
                  const dateStr = format(date, "yyyy-MM-dd");
                  return availabilityData[dateStr]?.hasBooking || false;
                },
                blocked: (date) => {
                  const dateStr = format(date, "yyyy-MM-dd");
                  const dayData = availabilityData[dateStr];
                  return !dayData?.isAvailable && !dayData?.hasBooking;
                },
                customPrice: (date) => {
                  const dateStr = format(date, "yyyy-MM-dd");
                  return !!availabilityData[dateStr]?.priceOverride;
                },
              }}
              modifiersClassNames={{
                booked: "bg-blue-100 text-blue-900 hover:bg-blue-200",
                blocked: "bg-red-100 text-red-900 hover:bg-red-200",
                customPrice: "bg-green-100 text-green-900 hover:bg-green-200",
              }}
              onDayClick={handleDateClick}
            />
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Edit Availability -{" "}
              {editingDate && format(editingDate, "MMMM d, yyyy")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="available"
                checked={editForm.isAvailable}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    isAvailable: e.target.checked,
                  }))
                }
                className="rounded"
              />
              <Label htmlFor="available">Available for booking</Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="price">Custom Price (optional)</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="price"
                  type="number"
                  placeholder="Leave empty for default price"
                  value={editForm.priceOverride}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      priceOverride: e.target.value,
                    }))
                  }
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="minStay">Minimum Stay (nights)</Label>
              <Input
                id="minStay"
                type="number"
                min="1"
                value={editForm.minimumStay}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    minimumStay: parseInt(e.target.value) || 1,
                  }))
                }
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setShowEditDialog(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleSaveSingleDate}>Save Changes</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Pricing Modal */}
      <PricingModal
        open={showPricingModal}
        onOpenChange={setShowPricingModal}
        startDate={selectedRange.start}
        endDate={selectedRange.end}
        propertyId={selectedProperty}
        basePrice={propertyBasePrice}
        onSave={async (pricePerNight: number, minimumStay: number) => {
          if (selectedRange.start && selectedRange.end) {
            await handleBulkUpdate("price");
            // Update with custom pricing
            const dates = eachDayOfInterval({
              start: selectedRange.start,
              end: selectedRange.end,
            });

            const updates = dates.map((date) => ({
              property_id: selectedProperty,
              date: format(date, "yyyy-MM-dd"),
              is_available: true,
              price_override: pricePerNight,
              minimum_stay: minimumStay,
            }));

            const { error } = await supabase
              .from("property_availability")
              .upsert(updates, { onConflict: "property_id,date" });

            if (error) {
              throw error;
            }

            toast({
              title: "Success",
              description: `Custom pricing set for ${dates.length} dates`,
            });

            setSelectedRange({ start: null, end: null });
            setBulkEditMode(false);
            loadAvailabilityData();
          }
        }}
        loading={loading}
      />
    </div>
  );
}
