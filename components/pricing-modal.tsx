"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { DollarSign, Calendar, TrendingUp, TrendingDown } from "lucide-react";
import { format, eachDayOfInterval, differenceInDays } from "date-fns";
import { cn } from "@/lib/utils";

interface PricingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  startDate: Date | null;
  endDate: Date | null;
  propertyId: string;
  basePrice: number;
  onSave: (pricePerNight: number, minimumStay: number) => Promise<void>;
  loading?: boolean;
}

interface PricingSuggestion {
  price: number;
  reason: string;
  type: "increase" | "decrease" | "maintain";
}

export function PricingModal({
  open,
  onOpenChange,
  startDate,
  endDate,
  propertyId,
  basePrice,
  onSave,
  loading = false,
}: PricingModalProps) {
  const [customPrice, setCustomPrice] = useState<string>("");
  const [minimumStay, setMinimumStay] = useState<number>(1);
  const [suggestions, setSuggestions] = useState<PricingSuggestion[]>([]);

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      setCustomPrice(basePrice.toString());
      setMinimumStay(1);
      generatePricingSuggestions();
    }
  }, [open, basePrice]);

  const generatePricingSuggestions = () => {
    if (!startDate || !endDate) {
      return;
    }

    const suggestions: PricingSuggestion[] = [];
    const nights = differenceInDays(endDate, startDate);

    // Weekend pricing
    const dates = eachDayOfInterval({ start: startDate, end: endDate });
    const hasWeekend = dates.some(
      (date) => date.getDay() === 5 || date.getDay() === 6
    );

    if (hasWeekend) {
      suggestions.push({
        price: Math.round(basePrice * 1.2),
        reason: "Weekend premium (+20%)",
        type: "increase",
      });
    }

    // Long stay discount
    if (nights >= 7) {
      suggestions.push({
        price: Math.round(basePrice * 0.9),
        reason: "Weekly stay discount (-10%)",
        type: "decrease",
      });
    }

    if (nights >= 28) {
      suggestions.push({
        price: Math.round(basePrice * 0.8),
        reason: "Monthly stay discount (-20%)",
        type: "decrease",
      });
    }

    // Seasonal adjustments (simplified)
    const month = startDate.getMonth();
    if ([5, 6, 7].includes(month)) {
      // Summer months
      suggestions.push({
        price: Math.round(basePrice * 1.3),
        reason: "Summer season (+30%)",
        type: "increase",
      });
    }

    if ([11, 0].includes(month)) {
      // Winter holidays
      suggestions.push({
        price: Math.round(basePrice * 1.4),
        reason: "Holiday season (+40%)",
        type: "increase",
      });
    }

    // Last minute booking (within 7 days)
    const daysUntilCheckIn = differenceInDays(startDate, new Date());
    if (daysUntilCheckIn <= 7 && daysUntilCheckIn >= 0) {
      suggestions.push({
        price: Math.round(basePrice * 0.85),
        reason: "Last minute discount (-15%)",
        type: "decrease",
      });
    }

    // Default suggestion
    if (suggestions.length === 0) {
      suggestions.push({
        price: basePrice,
        reason: "Keep current price",
        type: "maintain",
      });
    }

    setSuggestions(suggestions.slice(0, 4)); // Limit to 4 suggestions
  };

  const handleSave = async () => {
    const price = parseFloat(customPrice);
    if (isNaN(price) || price <= 0) {
      return;
    }

    await onSave(price, minimumStay);
    onOpenChange(false);
  };

  const applySuggestion = (suggestion: PricingSuggestion) => {
    setCustomPrice(suggestion.price.toString());
  };

  const calculateTotal = () => {
    if (!startDate || !endDate) {
      return 0;
    }
    const nights = differenceInDays(endDate, startDate);
    const price = parseFloat(customPrice) || 0;
    return nights * price;
  };

  const formatDateRange = () => {
    if (!startDate || !endDate) {
      return "";
    }
    return `${format(startDate, "MMM d")} - ${format(endDate, "MMM d, yyyy")}`;
  };

  const nights =
    startDate && endDate ? differenceInDays(endDate, startDate) : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Set Custom Pricing
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Date Range Info */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="h-4 w-4 text-slate-500" />
                <span className="text-sm font-medium">{formatDateRange()}</span>
              </div>
              <p className="text-sm text-slate-600">
                {nights} night{nights !== 1 ? "s" : ""}
              </p>
            </CardContent>
          </Card>

          {/* Pricing Suggestions */}
          {suggestions.length > 0 && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">Pricing Suggestions</Label>
              <div className="grid grid-cols-1 gap-2">
                {suggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => applySuggestion(suggestion)}
                    className={cn(
                      "flex items-center justify-between p-3 border rounded-lg text-left hover:bg-slate-50 transition-colors",
                      customPrice === suggestion.price.toString() &&
                        "border-primary bg-primary/5"
                    )}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">${suggestion.price}</span>
                        {suggestion.type === "increase" && (
                          <TrendingUp className="h-3 w-3 text-green-500" />
                        )}
                        {suggestion.type === "decrease" && (
                          <TrendingDown className="h-3 w-3 text-red-500" />
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        {suggestion.reason}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Custom Price Input */}
          <div className="space-y-2">
            <Label htmlFor="customPrice">Price per Night</Label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-500" />
              <Input
                id="customPrice"
                type="number"
                min="1"
                step="1"
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                className="pl-10"
                placeholder="Enter price"
              />
            </div>
          </div>

          {/* Minimum Stay */}
          <div className="space-y-2">
            <Label htmlFor="minimumStay">Minimum Stay (nights)</Label>
            <Input
              id="minimumStay"
              type="number"
              min="1"
              value={minimumStay}
              onChange={(e) => setMinimumStay(parseInt(e.target.value) || 1)}
            />
          </div>

          {/* Total Calculation */}
          {nights > 0 && customPrice && (
            <Card>
              <CardContent className="p-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">
                    Total for {nights} nights:
                  </span>
                  <span className="font-bold text-lg">${calculateTotal()}</span>
                </div>
                <div className="flex justify-between items-center text-sm text-slate-500 mt-1">
                  <span>vs. base price:</span>
                  <span>${nights * basePrice}</span>
                </div>
              </CardContent>
            </Card>
          )}

          <Separator />

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={loading || !customPrice || parseFloat(customPrice) <= 0}
              className="flex-1"
            >
              {loading ? "Saving..." : "Save Pricing"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
