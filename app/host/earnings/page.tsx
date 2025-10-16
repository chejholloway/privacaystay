"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/contexts/auth-context";
import { AnalyticsDashboard } from "@/components/analytics/analytics-dashboard";
import { useHostAnalytics } from "@/hooks/use-host-analytics";
import { supabase } from "@/lib/supabase";
import { Property } from "@/types";
import { AnalyticsPeriod } from "@/lib/host-analytics";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function HostEarningsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loadingProperties, setLoadingProperties] = useState(true);

  const {
    bookingStats,
    revenueData,
    propertyPerformance,
    guestAnalytics,
    marketInsights,
    loading,
    error,
    selectedPeriod,
    selectedPropertyId,
    setPeriod,
    setPropertyId,
    refresh,
    exportData,
  } = useHostAnalytics({
    hostId: user?.id || "",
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
    } catch (error) {
      console.error("Error loading properties:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load properties",
      });
    } finally {
      setLoadingProperties(false);
    }
  }

  const handlePeriodChange = (period: AnalyticsPeriod) => {
    setPeriod(period);
  };

  const handlePropertyChange = (propertyId: string | null) => {
    setPropertyId(propertyId);
  };

  const handleRefresh = async () => {
    await refresh();
    toast({
      title: "Data Refreshed",
      description: "Analytics data has been updated",
    });
  };

  if (!user?.is_host) {
    return null;
  }

  if (loadingProperties) {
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
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Download className="h-8 w-8 text-slate-400" />
            </div>
            <h2 className="text-2xl font-bold mb-2">No Properties Found</h2>
            <p className="text-slate-600 mb-6">
              You need to have active properties to view analytics and earnings.
            </p>
            <Button onClick={() => router.push("/host/properties")}>
              Manage Properties
            </Button>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  if (error) {
    return (
      <ProtectedRoute>
        <div className="container mx-auto px-4 py-8">
          <Card>
            <CardContent className="p-8 text-center">
              <h2 className="text-xl font-semibold mb-2">
                Error Loading Analytics
              </h2>
              <p className="text-slate-600 mb-4">{error}</p>
              <Button onClick={handleRefresh}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            </CardContent>
          </Card>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="bg-slate-50 min-h-screen">
        <div className="container mx-auto px-4 py-8">
          {/* Header Actions */}
          <div className="flex justify-end gap-2 mb-6">
            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={loading}
            >
              <RefreshCw
                className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button variant="outline" onClick={exportData}>
              <Download className="w-4 h-4 mr-2" />
              Export Data
            </Button>
          </div>

          {/* Analytics Dashboard */}
          {bookingStats && guestAnalytics && marketInsights ? (
            <AnalyticsDashboard
              hostId={user.id}
              properties={properties}
              bookingStats={bookingStats}
              revenueData={revenueData}
              propertyPerformance={propertyPerformance}
              guestAnalytics={guestAnalytics}
              marketInsights={marketInsights}
              onPeriodChange={handlePeriodChange}
              onPropertyChange={handlePropertyChange}
              loading={loading}
            />
          ) : (
            <div className="space-y-6">
              {/* Loading skeleton */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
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
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
