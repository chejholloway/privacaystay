"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Calendar,
  Users,
  Info,
  TrendingUp,
  TrendingDown,
  Calculator,
  Receipt,
  Percent,
} from "lucide-react";
import { format, differenceInDays, isWeekend } from "date-fns";
import { Property } from "@/types";

interface PriceBreakdown {
  basePrice: number;
  totalNights: number;
  subtotal: number;
  cleaningFee: number;
  serviceFee: number;
  taxes: number;
  discounts: number;
  total: number;
  pricePerNight: number;
  weekendNights: number;
  weekdayNights: number;
  weekendPremium: number;
  longStayDiscount: number;
  seasonalAdjustment: number;
}

interface PriceCalculatorProps {
  property: Property;
  checkIn: string;
  checkOut: string;
  guests: number;
  onPriceChange?: (breakdown: PriceBreakdown) => void;
  showDetailedBreakdown?: boolean;
  className?: string;
}

interface SeasonalRate {
  name: string;
  startMonth: number;
  endMonth: number;
  multiplier: number;
  color: string;
}

const SEASONAL_RATES: SeasonalRate[] = [
  {
    name: "Peak Summer",
    startMonth: 6,
    endMonth: 8,
    multiplier: 1.3,
    color: "bg-red-100 text-red-800",
  },
  {
    name: "Holiday Season",
    startMonth: 11,
    endMonth: 0,
    multiplier: 1.4,
    color: "bg-purple-100 text-purple-800",
  },
  {
    name: "Spring Break",
    startMonth: 2,
    endMonth: 4,
    multiplier: 1.2,
    color: "bg-green-100 text-green-800",
  },
  {
    name: "Off Season",
    startMonth: 1,
    endMonth: 1,
    multiplier: 0.9,
    color: "bg-blue-100 text-blue-800",
  },
];

export function PriceCalculator({
  property,
  checkIn,
  checkOut,
  guests,
  onPriceChange,
  showDetailedBreakdown = true,
  className,
}: PriceCalculatorProps) {
  const [breakdown, setBreakdown] = useState<PriceBreakdown | null>(null);

  // Calculate price breakdown
  const calculatePricing = useMemo(() => {
    if (!checkIn || !checkOut || !property) {
      return null;
    }

    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    const totalNights = differenceInDays(checkOutDate, checkInDate);

    if (totalNights <= 0) {
      return null;
    }

    // Base pricing
    const basePrice = property.base_price || property.price_per_night;

    // Count weekend vs weekday nights
    let weekendNights = 0;
    let weekdayNights = 0;

    for (let i = 0; i < totalNights; i++) {
      const currentDate = new Date(checkInDate);
      currentDate.setDate(currentDate.getDate() + i);

      if (isWeekend(currentDate)) {
        weekendNights++;
      } else {
        weekdayNights++;
      }
    }

    // Weekend premium (20% increase for weekend nights)
    const weekendPremium = weekendNights * basePrice * 0.2;

    // Seasonal adjustment
    const month = checkInDate.getMonth();
    const seasonalRate = SEASONAL_RATES.find((rate) => {
      if (rate.startMonth <= rate.endMonth) {
        return month >= rate.startMonth && month <= rate.endMonth;
      } else {
        // Handle year-end seasons (like holiday season)
        return month >= rate.startMonth || month <= rate.endMonth;
      }
    });

    const seasonalMultiplier = seasonalRate?.multiplier || 1;
    const seasonalAdjustment =
      basePrice * totalNights * (seasonalMultiplier - 1);

    // Calculate subtotal with adjustments
    const subtotal =
      basePrice * totalNights + weekendPremium + seasonalAdjustment;

    // Long stay discounts
    let longStayDiscount = 0;
    if (totalNights >= 28) {
      longStayDiscount = subtotal * 0.2; // 20% monthly discount
    } else if (totalNights >= 7) {
      longStayDiscount = subtotal * 0.1; // 10% weekly discount
    }

    // Fees
    const cleaningFee = property.cleaning_fee || 0;
    const serviceFeePercentage = property.service_fee_percentage || 12;
    const serviceFee =
      (subtotal - longStayDiscount) * (serviceFeePercentage / 100);

    // Taxes (simplified - would be location-based in real implementation)
    const taxRate = 0.08; // 8% tax rate
    const taxes =
      (subtotal - longStayDiscount + cleaningFee + serviceFee) * taxRate;

    // Total calculation
    const total =
      subtotal - longStayDiscount + cleaningFee + serviceFee + taxes;

    return {
      basePrice,
      totalNights,
      subtotal,
      cleaningFee,
      serviceFee,
      taxes,
      discounts: longStayDiscount,
      total,
      pricePerNight: subtotal / totalNights,
      weekendNights,
      weekdayNights,
      weekendPremium,
      longStayDiscount,
      seasonalAdjustment,
    };
  }, [property, checkIn, checkOut]);

  // Update breakdown when calculation changes
  useEffect(() => {
    if (calculatePricing) {
      setBreakdown(calculatePricing);
      onPriceChange?.(calculatePricing);
    }
  }, [calculatePricing, onPriceChange]);

  if (!breakdown) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="text-center text-slate-500">
            <Calculator className="mx-auto h-8 w-8 mb-2" />
            <p>Select dates to see pricing</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDateRange = () => {
    return `${format(new Date(checkIn), "MMM d")} - ${format(new Date(checkOut), "MMM d, yyyy")}`;
  };

  const getCurrentSeason = () => {
    const month = new Date(checkIn).getMonth();
    return SEASONAL_RATES.find((rate) => {
      if (rate.startMonth <= rate.endMonth) {
        return month >= rate.startMonth && month <= rate.endMonth;
      } else {
        return month >= rate.startMonth || month <= rate.endMonth;
      }
    });
  };

  const currentSeason = getCurrentSeason();

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Receipt className="h-5 w-5" />
          Price Breakdown
        </CardTitle>
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Calendar className="h-4 w-4" />
          <span>{formatDateRange()}</span>
          <span>•</span>
          <Users className="h-4 w-4" />
          <span>
            {guests} guest{guests !== 1 ? "s" : ""}
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Total Price Display */}
        <div className="text-center p-4 bg-slate-50 rounded-lg">
          <div className="text-3xl font-bold text-slate-900">
            {formatCurrency(breakdown.total)}
          </div>
          <div className="text-sm text-slate-600">
            Total for {breakdown.totalNights} night
            {breakdown.totalNights !== 1 ? "s" : ""}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Avg {formatCurrency(breakdown.total / breakdown.totalNights)} per
            night
          </div>
        </div>

        {showDetailedBreakdown && (
          <Tabs defaultValue="breakdown" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="breakdown">Breakdown</TabsTrigger>
              <TabsTrigger value="details">Details</TabsTrigger>
            </TabsList>

            <TabsContent value="breakdown" className="space-y-4">
              {/* Base Pricing */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm">
                    {formatCurrency(breakdown.basePrice)} ×{" "}
                    {breakdown.totalNights} nights
                  </span>
                  <span className="font-medium">
                    {formatCurrency(
                      breakdown.basePrice * breakdown.totalNights
                    )}
                  </span>
                </div>

                {/* Weekend Premium */}
                {breakdown.weekendPremium > 0 && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="flex items-center gap-1">
                      Weekend premium ({breakdown.weekendNights} nights)
                      <TrendingUp className="h-3 w-3 text-orange-500" />
                    </span>
                    <span className="text-orange-600">
                      +{formatCurrency(breakdown.weekendPremium)}
                    </span>
                  </div>
                )}

                {/* Seasonal Adjustment */}
                {breakdown.seasonalAdjustment !== 0 && currentSeason && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="flex items-center gap-2">
                      <Badge
                        variant="secondary"
                        className={currentSeason.color}
                      >
                        {currentSeason.name}
                      </Badge>
                      {breakdown.seasonalAdjustment > 0 ? (
                        <TrendingUp className="h-3 w-3 text-red-500" />
                      ) : (
                        <TrendingDown className="h-3 w-3 text-green-500" />
                      )}
                    </span>
                    <span
                      className={
                        breakdown.seasonalAdjustment > 0
                          ? "text-red-600"
                          : "text-green-600"
                      }
                    >
                      {breakdown.seasonalAdjustment > 0 ? "+" : ""}
                      {formatCurrency(breakdown.seasonalAdjustment)}
                    </span>
                  </div>
                )}

                <Separator />

                {/* Subtotal */}
                <div className="flex justify-between items-center font-medium">
                  <span>Subtotal</span>
                  <span>{formatCurrency(breakdown.subtotal)}</span>
                </div>

                {/* Long Stay Discount */}
                {breakdown.longStayDiscount > 0 && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="flex items-center gap-1 text-green-600">
                      {breakdown.totalNights >= 28 ? "Monthly" : "Weekly"} stay
                      discount
                      <TrendingDown className="h-3 w-3" />
                    </span>
                    <span className="text-green-600">
                      -{formatCurrency(breakdown.longStayDiscount)}
                    </span>
                  </div>
                )}

                <Separator />

                {/* Fees */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span>Cleaning fee</span>
                    <span>{formatCurrency(breakdown.cleaningFee)}</span>
                  </div>

                  <div className="flex justify-between items-center text-sm">
                    <span className="flex items-center gap-1">
                      Service fee
                      <Info className="h-3 w-3 text-slate-400" />
                    </span>
                    <span>{formatCurrency(breakdown.serviceFee)}</span>
                  </div>

                  <div className="flex justify-between items-center text-sm">
                    <span className="flex items-center gap-1">
                      Taxes
                      <Percent className="h-3 w-3 text-slate-400" />
                    </span>
                    <span>{formatCurrency(breakdown.taxes)}</span>
                  </div>
                </div>

                <Separator />

                {/* Total */}
                <div className="flex justify-between items-center text-lg font-bold">
                  <span>Total</span>
                  <span>{formatCurrency(breakdown.total)}</span>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="details" className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="space-y-2">
                  <div className="font-medium text-slate-700">Stay Details</div>
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span>Total nights:</span>
                      <span>{breakdown.totalNights}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Weekday nights:</span>
                      <span>{breakdown.weekdayNights}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Weekend nights:</span>
                      <span>{breakdown.weekendNights}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Guests:</span>
                      <span>{guests}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="font-medium text-slate-700">Pricing Info</div>
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span>Base rate:</span>
                      <span>{formatCurrency(breakdown.basePrice)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Avg per night:</span>
                      <span>{formatCurrency(breakdown.pricePerNight)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Service fee:</span>
                      <span>{property.service_fee_percentage || 12}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tax rate:</span>
                      <span>8%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Savings Summary */}
              {breakdown.longStayDiscount > 0 && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2 text-green-800 font-medium text-sm">
                    <TrendingDown className="h-4 w-4" />
                    You&apos;re saving{" "}
                    {formatCurrency(breakdown.longStayDiscount)}
                  </div>
                  <p className="text-xs text-green-700 mt-1">
                    {breakdown.totalNights >= 28
                      ? "Monthly stay discount applied"
                      : "Weekly stay discount applied"}
                  </p>
                </div>
              )}

              {/* Season Info */}
              {currentSeason && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="secondary" className={currentSeason.color}>
                      {currentSeason.name}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600">
                    {currentSeason.multiplier > 1
                      ? `Peak season pricing (+${Math.round((currentSeason.multiplier - 1) * 100)}%)`
                      : `Off-season pricing (${Math.round((1 - currentSeason.multiplier) * 100)}% off)`}
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}

        {/* Quick Summary for Compact View */}
        {!showDetailedBreakdown && (
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>
                {formatCurrency(breakdown.basePrice)} × {breakdown.totalNights}{" "}
                nights
              </span>
              <span>{formatCurrency(breakdown.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Cleaning fee</span>
              <span>{formatCurrency(breakdown.cleaningFee)}</span>
            </div>
            <div className="flex justify-between">
              <span>Service fee</span>
              <span>{formatCurrency(breakdown.serviceFee)}</span>
            </div>
            <div className="flex justify-between">
              <span>Taxes</span>
              <span>{formatCurrency(breakdown.taxes)}</span>
            </div>
            {breakdown.longStayDiscount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount</span>
                <span>-{formatCurrency(breakdown.longStayDiscount)}</span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between font-bold">
              <span>Total</span>
              <span>{formatCurrency(breakdown.total)}</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
