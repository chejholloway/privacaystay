'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CalendarIcon, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react';
import { format, addDays, isBefore, isAfter, isSameDay, startOfDay } from 'date-fns';
import { cn } from '@/lib/utils';
import { AvailabilityService, DateSuggestion } from '@/lib/availability-service';
import { useToast } from '@/hooks/use-toast';

interface DateRangePickerProps {
  checkIn?: string;
  checkOut?: string;
  onDateChange: (checkIn: string | undefined, checkOut: string | undefined) => void;
  propertyId?: string;
  guests?: number;
  minDate?: Date;
  maxDate?: Date;
  unavailableDates?: string[];
  showSuggestions?: boolean;
  className?: string;
}

interface CalendarDay {
  date: Date;
  available: boolean;
  price?: number;
  isToday: boolean;
  isSelected: boolean;
  isInRange: boolean;
  isRangeStart: boolean;
  isRangeEnd: boolean;
}

export function DateRangePicker({
  checkIn,
  checkOut,
  onDateChange,
  propertyId,
  guests = 1,
  minDate = new Date(),
  maxDate,
  unavailableDates = [],
  showSuggestions = true,
  className,
}: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedCheckIn, setSelectedCheckIn] = useState<Date | undefined>(
    checkIn ? new Date(checkIn) : undefined
  );
  const [selectedCheckOut, setSelectedCheckOut] = useState<Date | undefined>(
    checkOut ? new Date(checkOut) : undefined
  );
  const [availabilityCalendar, setAvailabilityCalendar] = useState<
    Record<string, { available: boolean; price?: number }>
  >({});
  const [suggestions, setSuggestions] = useState<DateSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const { toast } = useToast();

  // Load availability calendar when property changes
  useEffect(() => {
    if (propertyId) {
      loadAvailabilityCalendar();
    }
  }, [propertyId, currentMonth]);

  // Generate suggestions when dates are unavailable
  useEffect(() => {
    if (propertyId && checkIn && checkOut && showSuggestions) {
      generateSuggestions();
    }
  }, [propertyId, checkIn, checkOut, guests]);

  const loadAvailabilityCalendar = async () => {
    if (!propertyId) return;

    try {
      const startDate = format(currentMonth, 'yyyy-MM-dd');
      const calendar = await AvailabilityService.getAvailabilityCalendar(
        propertyId,
        startDate
      );

      const calendarMap: Record<string, { available: boolean; price?: number }> = {};
      calendar.forEach(day => {
        calendarMap[day.date] = {
          available: day.available,
          price: day.price,
        };
      });

      setAvailabilityCalendar(calendarMap);
    } catch (error) {
      console.error('Error loading availability calendar:', error);
    }
  };

  const generateSuggestions = async () => {
    if (!propertyId || !checkIn || !checkOut) return;

    setLoadingSuggestions(true);
    try {
      const dateSuggestions = await AvailabilityService.getDateSuggestions(
        propertyId,
        checkIn,
        checkOut,
        guests,
        3 // flexible days
      );

      setSuggestions(dateSuggestions.filter(s => s.available).slice(0, 5));
    } catch (error) {
      console.error('Error generating date suggestions:', error);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const isDateUnavailable = useCallback((date: Date): boolean => {
    const dateStr = format(date, 'yyyy-MM-dd');
    
    // Check unavailable dates prop
    if (unavailableDates.includes(dateStr)) return true;
    
    // Check availability calendar
    const availability = availabilityCalendar[dateStr];
    if (availability && !availability.available) return true;
    
    return false;
  }, [unavailableDates, availabilityCalendar]);

  const handleDateSelect = (date: Date | undefined) => {
    if (!date) return;

    // Check if date is unavailable
    if (isDateUnavailable(date)) {
      toast({
        variant: 'destructive',
        title: 'Date Unavailable',
        description: 'This date is not available. Please select another date.',
      });
      return;
    }

    if (!selectedCheckIn || (selectedCheckIn && selectedCheckOut)) {
      // Start new selection
      setSelectedCheckIn(date);
      setSelectedCheckOut(undefined);
    } else if (selectedCheckIn && !selectedCheckOut) {
      // Complete the range
      if (isBefore(date, selectedCheckIn)) {
        // If selected date is before check-in, swap them
        setSelectedCheckOut(selectedCheckIn);
        setSelectedCheckIn(date);
      } else {
        setSelectedCheckOut(date);
      }
    }
  };

  const handleApply = () => {
    if (selectedCheckIn && selectedCheckOut) {
      // Check if any dates in the range are unavailable
      const start = selectedCheckIn;
      const end = selectedCheckOut;
      let hasUnavailableDates = false;

      for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
        if (isDateUnavailable(d)) {
          hasUnavailableDates = true;
          break;
        }
      }

      if (hasUnavailableDates) {
        toast({
          variant: 'destructive',
          title: 'Unavailable Dates',
          description: 'Some dates in your selected range are unavailable.',
        });
        return;
      }

      onDateChange(
        format(selectedCheckIn, 'yyyy-MM-dd'),
        format(selectedCheckOut, 'yyyy-MM-dd')
      );
      setIsOpen(false);
    }
  };

  const handleClear = () => {
    setSelectedCheckIn(undefined);
    setSelectedCheckOut(undefined);
    onDateChange(undefined, undefined);
  };

  const applySuggestion = (suggestion: DateSuggestion) => {
    setSelectedCheckIn(new Date(suggestion.checkIn));
    setSelectedCheckOut(new Date(suggestion.checkOut));
    onDateChange(suggestion.checkIn, suggestion.checkOut);
    setIsOpen(false);
  };

  const formatDateRange = () => {
    if (checkIn && checkOut) {
      return `${format(new Date(checkIn), 'MMM d')} - ${format(new Date(checkOut), 'MMM d')}`;
    }
    if (checkIn) {
      return `${format(new Date(checkIn), 'MMM d')} - Select checkout`;
    }
    return 'Select dates';
  };

  const getDayProps = (date: Date) => {
    const isUnavailable = isDateUnavailable(date);
    const isSelected = selectedCheckIn && isSameDay(date, selectedCheckIn) ||
                      selectedCheckOut && isSameDay(date, selectedCheckOut);
    const isInRange = selectedCheckIn && selectedCheckOut &&
                     isAfter(date, selectedCheckIn) && isBefore(date, selectedCheckOut);
    const isToday = isSameDay(date, new Date());

    return {
      disabled: isUnavailable || isBefore(date, startOfDay(minDate)) || 
                (maxDate && isAfter(date, maxDate)),
      selected: isSelected,
      className: cn(
        'relative',
        isUnavailable && 'opacity-50 cursor-not-allowed',
        isInRange && 'bg-primary/10',
        isSelected && 'bg-primary text-primary-foreground',
        isToday && !isSelected && 'bg-accent'
      ),
    };
  };

  return (
    <div className={cn('flex flex-col space-y-2', className)}>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              'justify-start text-left font-normal',
              !checkIn && 'text-muted-foreground'
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {formatDateRange()}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-semibold">Select dates</h4>
              <div className="flex space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentMonth(addDays(currentMonth, -30))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentMonth(addDays(currentMonth, 30))}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <Calendar
              mode="single"
              selected={selectedCheckIn}
              onSelect={handleDateSelect}
              month={currentMonth}
              onMonthChange={setCurrentMonth}
              numberOfMonths={2}
              modifiers={{
                unavailable: (date) => isDateUnavailable(date),
                inRange: (date) => !!(selectedCheckIn && selectedCheckOut &&
                  isAfter(date, selectedCheckIn) && isBefore(date, selectedCheckOut)),
              }}
              modifiersStyles={{
                unavailable: { opacity: 0.5, textDecoration: 'line-through' },
                inRange: { backgroundColor: 'hsl(var(--primary) / 0.1)' },
              }}
              disabled={(date) => 
                isBefore(date, startOfDay(minDate)) || 
                (maxDate && isAfter(date, maxDate)) ||
                isDateUnavailable(date)
              }
            />

            {/* Price display for available dates */}
            {propertyId && (
              <div className="mt-4 text-xs text-muted-foreground">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span>Available</span>
                  <div className="w-3 h-3 bg-red-500 rounded-full ml-4"></div>
                  <span>Unavailable</span>
                </div>
              </div>
            )}

            <Separator className="my-4" />

            <div className="flex justify-between space-x-2">
              <Button variant="outline" onClick={handleClear} size="sm">
                Clear
              </Button>
              <Button 
                onClick={handleApply} 
                disabled={!selectedCheckIn || !selectedCheckOut}
                size="sm"
              >
                Apply
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {/* Date Suggestions */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <AlertCircle className="h-4 w-4" />
            <span>Alternative dates available:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((suggestion, index) => (
              <Button
                key={index}
                variant="outline"
                size="sm"
                onClick={() => applySuggestion(suggestion)}
                className="text-xs"
              >
                <div className="flex flex-col items-start">
                  <span>
                    {format(new Date(suggestion.checkIn), 'MMM d')} - {' '}
                    {format(new Date(suggestion.checkOut), 'MMM d')}
                  </span>
                  <span className="text-muted-foreground">
                    ${suggestion.price} • {suggestion.reason}
                  </span>
                </div>
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Loading state for suggestions */}
      {loadingSuggestions && (
        <div className="text-sm text-muted-foreground">
          Finding alternative dates...
        </div>
      )}
    </div>
  );
}