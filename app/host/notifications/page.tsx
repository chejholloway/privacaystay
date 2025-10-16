"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/contexts/auth-context";
import { NotificationCenter } from "@/components/notifications/notification-center";
import { useNotifications } from "@/hooks/use-notifications";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RefreshCw, Bell } from "lucide-react";

export default function HostNotificationsPage() {
  const { user } = useAuth();
  const router = useRouter();

  const {
    notifications,
    unreadCount,
    preferences,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    archiveNotification,
    updatePreferences,
    refresh,
  } = useNotifications({
    userId: user?.id || "",
    autoLoad: true,
    realTimeUpdates: true,
  });

  useEffect(() => {
    if (user && !user.is_host) {
      router.push("/profile");
    }
  }, [user, router]);

  if (!user?.is_host) {
    return null;
  }

  if (error) {
    return (
      <ProtectedRoute>
        <div className="container mx-auto px-4 py-8">
          <Card>
            <CardContent className="p-8 text-center">
              <Bell className="h-12 w-12 mx-auto mb-4 text-slate-300" />
              <h2 className="text-xl font-semibold mb-2">
                Error Loading Notifications
              </h2>
              <p className="text-slate-600 mb-4">{error}</p>
              <Button onClick={refresh}>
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
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                Notifications
              </h1>
              <p className="text-slate-600 mt-1">
                Stay updated with your property bookings and business insights
              </p>
            </div>

            <Button variant="outline" onClick={refresh} disabled={loading}>
              <RefreshCw
                className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>

          {/* Notification Center */}
          <NotificationCenter
            notifications={notifications}
            unreadCount={unreadCount}
            preferences={preferences}
            loading={loading}
            onMarkAsRead={markAsRead}
            onMarkAllAsRead={markAllAsRead}
            onArchive={archiveNotification}
            onUpdatePreferences={updatePreferences}
          />
        </div>
      </div>
    </ProtectedRoute>
  );
}
