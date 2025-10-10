'use client';

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { CheckCircle, XCircle, Clock, AlertTriangle, Calendar, DollarSign } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AvailabilityResponse } from '@/types/search';
import { DateSuggestion } from '@/lib/availability-service';
import { format } from 'date-fns';
import { formatPrice } from '@/lib/search-utils';

interface AvailabilityStatusProps {
  availability: AvailabilityResponse | null;
  loading?: boolean;
  error?: string | null;
  suggestions?: DateSuggestion[];
  onSuggestionSelect?: (suggestion: DateSuggestion) => void;
  showPriceBreakdown?: boolean;
  className?: string;
}

export function AvailabilityStatus({
  availability,
  loading = false,
  error = null,
  suggestions = [],
  onSuggestionSelect,
  showPriceBreakdown = true,
  className,
}: AvailabilityStatusProps) {
  if (loading) {
    return (
      <Card className={cn('w-full', className)}>
        <CardContent className="p-4">
          <div className="flex items-center space-x-2">
            <Clock className="h-4 w-4 animate-spin" />
            <span className="text-sm text-muted-foreground">
              Checking availability...
            </span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={cn('w-full border-destructive', className)}>
        <CardContent className="p-4">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            <span className="text-sm text-destructive">{error}</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!availability) {
    return null;
  }

  const { available, unavailableDates, priceBreakdown, minimumStay } = availability;

  return (
    <div className={cn('space-y-4', className)}>
      {/* Availability Status */}
      <Card className={cn(
        'w-full',
        available ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
      )}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {available ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <XCircle className="h-5 w-5 text-red-600" />
              )}
              <span className={cn(
                'font-medium',
                available ? 'text-green-800' : 'text-red-800'
              )}>
                {available ? 'Available' : 'Not Available'}
              </span>
            </div>
            
            {available && priceBreakdown && (
              <Badge variant="secondary" className="font-semibold">
                {formatPrice(priceBreakdown.totalPrice)} total
              </Badge>
            )}
          </div>

          {/* Minimum Stay Requirement */}
          {minimumStay > 1 && (
            <div className="mt-2 text-sm text-muted-foreground">
              Minimum stay: {minimumStay} night{minimumStay !== 1 ? 's' : ''}
            </div>
          )}

          {/* Unavailable Dates */}
          {!available && unavailableDates.length > 0 && (
            <div className="mt-2">
              <p className="text-sm text-red-700 mb-2">
                Unavailable dates in your selection:
              </p>
              <div className="flex flex-wrap gap-1">
                {unavailableDates.slice(0, 5).map((date, index) => (
                  <Badge key={index} variant="destructive" className="text-xs">
                    {format(new Date(date), 'MMM d')}
                  </Badge>
                ))}
                {unavailableDates.length > 5 && (
                  <Badge variant="destructive" className="text-xs">
                    +{unavailableDates.length - 5} more
                  </Badge>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Price Breakdown */}
      {available && priceBreakdown && showPriceBreakdown && (
        <Card>
          <CardContent className="p-4">
            <h4 className="font-medium mb-3 flex items-center">
              <DollarSign className="h-4 w-4 mr-2" />
              Price Breakdown
            </h4>
            
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>
                  {formatPrice(priceBreakdown.pricePerNight)} × {priceBreakdown.totalNights} night{priceBreakdown.totalNights !== 1 ? 's' : ''}
                </span>
                <span>{formatPrice(priceBreakdown.baseTotal)}</span>
              </div>
              
              {priceBreakdown.cleaningFee > 0 && (
                <div className="flex justify-between">
                  <span>Cleaning fee</span>
                  <span>{formatPrice(priceBreakdown.cleaningFee)}</span>
                </div>
              )}
              
              {priceBreakdown.serviceFee > 0 && (
                <div className="flex justify-between">
                  <span>Service fee</span>
                  <span>{formatPrice(priceBreakdown.serviceFee)}</span>
                </div>
              )}
              
              {priceBreakdown.taxes > 0 && (
                <div className="flex justify-between">
                  <span>Taxes</span>
                  <span>{formatPrice(priceBreakdown.taxes)}</span>
                </div>
              )}
              
              <Separator />
              
              <div className="flex justify-between font-semibold">
                <span>Total</span>
                <span>{formatPrice(priceBreakdown.totalPrice)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Date Suggestions */}
      {!available && suggestions.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <h4 className="font-medium mb-3 flex items-center">
              <Calendar className="h-4 w-4 mr-2" />
              Alternative Dates
            </h4>
            
            <div className="space-y-2">
              {suggestions.map((suggestion, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent cursor-pointer transition-colors"
                  onClick={() => onSuggestionSelect?.(suggestion)}
                >
                  <div className="flex-1">
                    <div className="font-medium">
                      {format(new Date(suggestion.checkIn), 'MMM d')} - {' '}
                      {format(new Date(suggestion.checkOut), 'MMM d')}
                    </div>
                    {suggestion.reason && (
                      <div className="text-sm text-muted-foreground">
                        {suggestion.reason}
                      </div>
                    )}
                  </div>
                  
                  <div className="text-right">
                    <div className="font-semibold">
                      {formatPrice(suggestion.price)}
                    </div>
                    <Badge 
                      variant={suggestion.available ? 'default' : 'secondary'}
                      className="text-xs"
                    >
                      {suggestion.available ? 'Available' : 'Check dates'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
            
            {suggestions.length > 0 && (
              <div className="mt-3 text-xs text-muted-foreground">
                Click on any date range to select it
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* No Suggestions Available */}
      {!available && suggestions.length === 0 && (
        <Card>
          <CardContent className="p-4 text-center">
            <AlertTriangle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              No alternative dates found. Try adjusting your search criteria.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Compact version for property cards
export function AvailabilityBadge({
  available,
  loading = false,
  minimumStay,
  className,
}: {
  available?: boolean;
  loading?: boolean;
  minimumStay?: number;
  className?: string;
}) {
  if (loading) {
    return (
      <Badge variant="secondary" className={cn('animate-pulse', className)}>
        <Clock className="h-3 w-3 mr-1" />
        Checking...
      </Badge>
    );
  }

  if (available === undefined) {
    return null;
  }

  return (
    <Badge
      variant={available ? 'default' : 'destructive'}
      className={className}
    >
      {available ? (
        <>
          <CheckCircle className="h-3 w-3 mr-1" />
          Available
          {minimumStay && minimumStay > 1 && (
            <span className="ml-1 text-xs">
              ({minimumStay}+ nights)
            </span>
          )}
        </>
      ) : (
        <>
          <XCircle className="h-3 w-3 mr-1" />
          Unavailable
        </>
      )}
    </Badge>
  );
}

// Quick availability indicator for search results
export function AvailabilityIndicator({
  available,
  price,
  loading = false,
  className,
}: {
  available?: boolean;
  price?: number;
  loading?: boolean;
  className?: string;
}) {
  if (loading) {
    return (
      <div className={cn('flex items-center space-x-1 text-xs text-muted-foreground', className)}>
        <Clock className="h-3 w-3 animate-spin" />
        <span>Checking...</span>
      </div>
    );
  }

  if (available === undefined) {
    return null;
  }

  return (
    <div className={cn(
      'flex items-center space-x-1 text-xs',
      available ? 'text-green-600' : 'text-red-600',
      className
    )}>
      {available ? (
        <CheckCircle className="h-3 w-3" />
      ) : (
        <XCircle className="h-3 w-3" />
      )}
      <span>
        {available ? 'Available' : 'Unavailable'}
        {available && price && (
          <span className="ml-1 font-medium">
            from {formatPrice(price)}
          </span>
        )}
      </span>
    </div>
  );
}