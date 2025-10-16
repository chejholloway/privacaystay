"use client";

import React, { useState, useEffect } from "react";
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
  TrendingUp,
  TrendingDown,
  DollarSign,
  Calendar,
  Users,
  Star,
  Eye,
  Heart,
  BarChart3,
  PieChart,
  Activity,
  Target,
  Award,
  Globe,
  Clock,
  Repeat,
} from "lucide-react";
import {
  BookingStats,
  RevenueData,
  PropertyPerformance,
  GuestAnalytics,
  MarketInsights,
  ANALYTICS_PERIODS,
  AnalyticsPeriod,
} from "@/lib/host-analytics";
import { Property } from "@/types";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { SimpleLineChart } from "./simple-charts";

interface AnalyticsDashboardProps {
  hostId: string;
  properties: Property[];
  bookingStats: BookingStats;
  revenueData: RevenueData[];
  propertyPerformance: PropertyPerformance[];
  guestAnalytics: GuestAnalytics;
  marketInsights: MarketInsights;
  onPeriodChange: (period: AnalyticsPeriod) => void;
  onPropertyChange: (propertyId: string | null) => void;
  loading?: boolean;
  className?: string;
}

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  color?: "blue" | "green" | "purple" | "orange" | "red";
  format?: "currency" | "percentage" | "number";
}

function MetricCard({
  title,
  value,
  change,
  changeLabel,
  icon: Icon,
  color = "blue",
  format = "number",
}: MetricCardProps) {
  const formatValue = (val: string | number) => {
    if (typeof val === "string") {
      return val;
    }

    switch (format) {
      case "currency":
        return new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          minimumFractionDigits: 0,
        }).format(val);
      case "percentage":
        return `${val.toFixed(1)}%`;
      default:
        return val.toLocaleString();
    }
  };

  const colorClasses = {
    blue: "bg-blue-100 text-blue-600",
    green: "bg-green-100 text-green-600",
    purple: "bg-purple-100 text-purple-600",
    orange: "bg-orange-100 text-orange-600",
    red: "bg-red-100 text-red-600",
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-slate-600 mb-1">{title}</p>
            <p className="text-2xl font-bold text-slate-900">
              {formatValue(value)}
            </p>
            {change !== undefined && (
              <div className="flex items-center mt-2">
                {change >= 0 ? (
                  <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
                )}
                <span
                  className={cn(
                    "text-sm font-medium",
                    change >= 0 ? "text-green-600" : "text-red-600"
                  )}
                >
                  {Math.abs(change).toFixed(1)}%
                </span>
                {changeLabel && (
                  <span className="text-sm text-slate-500 ml-1">
                    {changeLabel}
                  </span>
                )}
              </div>
            )}
          </div>
          <div
            className={cn(
              "w-12 h-12 rounded-full flex items-center justify-center",
              colorClasses[color]
            )}
          >
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function AnalyticsDashboard({
  hostId,
  properties,
  bookingStats,
  revenueData,
  propertyPerformance,
  guestAnalytics,
  marketInsights,
  onPeriodChange,
  onPropertyChange,
  loading = false,
  className,
}: AnalyticsDashboardProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<string>("Last 30 days");
  const [selectedProperty, setSelectedProperty] = useState<string>("all");

  const handlePeriodChange = (periodLabel: string) => {
    setSelectedPeriod(periodLabel);
    const period = ANALYTICS_PERIODS.find((p) => p.label === periodLabel);
    if (period) {
      onPeriodChange(period);
    }
  };

  const handlePropertyChange = (propertyId: string) => {
    setSelectedProperty(propertyId);
    onPropertyChange(propertyId === "all" ? null : propertyId);
  };

  if (loading) {
    return (
      <div className={cn("space-y-6", className)}>
        {/* Loading skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse space-y-3">
                  <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                  <div className="h-8 bg-slate-200 rounded w-1/2"></div>
                  <div className="h-4 bg-slate-200 rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Analytics Dashboard
          </h1>
          <p className="text-slate-600 mt-1">
            Track your property performance and revenue
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Select value={selectedProperty} onValueChange={handlePropertyChange}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Properties</SelectItem>
              {properties.map((property) => (
                <SelectItem key={property.id} value={property.id}>
                  {property.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedPeriod} onValueChange={handlePeriodChange}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ANALYTICS_PERIODS.map((period) => (
                <SelectItem key={period.label} value={period.label}>
                  {period.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Revenue"
          value={bookingStats.totalRevenue}
          change={12.5}
          changeLabel="vs last period"
          icon={DollarSign}
          color="green"
          format="currency"
        />

        <MetricCard
          title="Bookings"
          value={bookingStats.totalBookings}
          change={8.2}
          changeLabel="vs last period"
          icon={Calendar}
          color="blue"
        />

        <MetricCard
          title="Occupancy Rate"
          value={bookingStats.occupancyRate}
          change={-2.1}
          changeLabel="vs last period"
          icon={Activity}
          color="purple"
          format="percentage"
        />

        <MetricCard
          title="Avg Booking Value"
          value={bookingStats.averageBookingValue}
          change={15.3}
          changeLabel="vs last period"
          icon={Target}
          color="orange"
          format="currency"
        />
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="properties">Properties</TabsTrigger>
          <TabsTrigger value="guests">Guests</TabsTrigger>
          <TabsTrigger value="market">Market</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Revenue Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Revenue Trend
                </CardTitle>
              </CardHeader>
              <CardContent>
                <SimpleLineChart data={revenueData} height={200} />
              </CardContent>
            </Card>

            {/* Booking Status */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-5 w-5" />
                  Booking Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span className="text-sm">Confirmed</span>
                    </div>
                    <div className="text-right">
                      <span className="font-semibold">
                        {bookingStats.confirmedBookings}
                      </span>
                      <span className="text-sm text-slate-500 ml-1">
                        (
                        {(
                          (bookingStats.confirmedBookings /
                            bookingStats.totalBookings) *
                          100
                        ).toFixed(1)}
                        %)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                      <span className="text-sm">Pending</span>
                    </div>
                    <div className="text-right">
                      <span className="font-semibold">
                        {bookingStats.pendingBookings}
                      </span>
                      <span className="text-sm text-slate-500 ml-1">
                        (
                        {(
                          (bookingStats.pendingBookings /
                            bookingStats.totalBookings) *
                          100
                        ).toFixed(1)}
                        %)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                      <span className="text-sm">Completed</span>
                    </div>
                    <div className="text-right">
                      <span className="font-semibold">
                        {bookingStats.completedBookings}
                      </span>
                      <span className="text-sm text-slate-500 ml-1">
                        (
                        {(
                          (bookingStats.completedBookings /
                            bookingStats.totalBookings) *
                          100
                        ).toFixed(1)}
                        %)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="text-sm">Cancelled</span>
                    </div>
                    <div className="text-right">
                      <span className="font-semibold">
                        {bookingStats.cancelledBookings}
                      </span>
                      <span className="text-sm text-slate-500 ml-1">
                        (
                        {(
                          (bookingStats.cancelledBookings /
                            bookingStats.totalBookings) *
                          100
                        ).toFixed(1)}
                        %)
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                    <Clock className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Average Stay</p>
                    <p className="text-2xl font-bold">
                      {bookingStats.averageStayLength} nights
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <Users className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Total Guests</p>
                    <p className="text-2xl font-bold">
                      {guestAnalytics.totalGuests}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                    <Repeat className="h-6 w-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Repeat Guests</p>
                    <p className="text-2xl font-bold">
                      {guestAnalytics.repeatGuests}
                    </p>
                    <p className="text-xs text-slate-500">
                      {(
                        (guestAnalytics.repeatGuests /
                          guestAnalytics.totalGuests) *
                        100
                      ).toFixed(1)}
                      % of total
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="revenue" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Revenue Over Time</CardTitle>
              </CardHeader>
              <CardContent>
                <SimpleLineChart data={revenueData} height={300} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Revenue Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600">
                      Total Revenue
                    </span>
                    <span className="font-semibold">
                      ${bookingStats.totalRevenue.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600">
                      Average per Booking
                    </span>
                    <span className="font-semibold">
                      ${bookingStats.averageBookingValue.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600">
                      Revenue per Night
                    </span>
                    <span className="font-semibold">
                      $
                      {Math.round(
                        bookingStats.totalRevenue /
                          (bookingStats.confirmedBookings *
                            bookingStats.averageStayLength)
                      ).toLocaleString()}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="properties" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Property Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {propertyPerformance.map((property, index) => (
                  <div
                    key={property.propertyId}
                    className="border rounded-lg p-4"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold">
                        {property.propertyTitle}
                      </h3>
                      <Badge variant="outline">#{index + 1}</Badge>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-slate-600">Revenue</p>
                        <p className="font-semibold">
                          ${property.totalRevenue.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-600">Bookings</p>
                        <p className="font-semibold">
                          {property.totalBookings}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-600">Occupancy</p>
                        <p className="font-semibold">
                          {property.occupancyRate}%
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-600">Rating</p>
                        <div className="flex items-center gap-1">
                          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                          <span className="font-semibold">
                            {property.averageRating}
                          </span>
                          <span className="text-slate-500">
                            ({property.reviewCount})
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-3 text-sm">
                      <div className="flex items-center gap-2">
                        <Heart className="h-4 w-4 text-red-500" />
                        <span>{property.favoriteCount} favorites</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Eye className="h-4 w-4 text-blue-500" />
                        <span>{property.viewCount} views</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Target className="h-4 w-4 text-green-500" />
                        <span>{property.conversionRate}% conversion</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="guests" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  Guests by Country
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {guestAnalytics.guestsByCountry.map((country, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between"
                    >
                      <span className="text-sm">{country.country}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 rounded-full"
                            style={{
                              width: `${(country.count / guestAnalytics.totalGuests) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="text-sm font-semibold w-8 text-right">
                          {country.count}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Guests by Age
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {guestAnalytics.guestsByAge.map((age, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between"
                    >
                      <span className="text-sm">{age.ageRange}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-green-500 rounded-full"
                            style={{
                              width: `${(age.count / guestAnalytics.totalGuests) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="text-sm font-semibold w-8 text-right">
                          {age.count}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                    <Users className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Average Group Size</p>
                    <p className="text-2xl font-bold">
                      {guestAnalytics.averageGroupSize}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <Clock className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Booking Lead Time</p>
                    <p className="text-2xl font-bold">
                      {guestAnalytics.bookingLeadTime} days
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                    <Repeat className="h-6 w-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Repeat Rate</p>
                    <p className="text-2xl font-bold">
                      {(
                        (guestAnalytics.repeatGuests /
                          guestAnalytics.totalGuests) *
                        100
                      ).toFixed(1)}
                      %
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="market" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Market Comparison
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600">
                      Average Market Rate
                    </span>
                    <span className="font-semibold">
                      ${marketInsights.averageMarketRate}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600">Competitors</span>
                    <span className="font-semibold">
                      {marketInsights.competitorCount}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600">
                      Market Occupancy
                    </span>
                    <span className="font-semibold">
                      {marketInsights.marketOccupancy}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Seasonal Trends
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {marketInsights.seasonalTrends.map((trend, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between"
                    >
                      <span className="text-sm w-8">{trend.month}</span>
                      <div className="flex-1 mx-3">
                        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 rounded-full transition-all"
                            style={{ width: `${trend.demandScore}%` }}
                          />
                        </div>
                      </div>
                      <span className="text-sm font-semibold w-8 text-right">
                        {trend.demandScore}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5" />
                Pricing Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {marketInsights.pricingRecommendations.map(
                  (recommendation, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg"
                    >
                      <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-semibold text-blue-600">
                          {index + 1}
                        </span>
                      </div>
                      <p className="text-sm text-blue-900">{recommendation}</p>
                    </div>
                  )
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
