"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Calendar,
  DollarSign,
  Home,
  Users,
  Bell,
  TrendingUp,
  AlertCircle,
  RefreshCw,
  Zap,
} from "lucide-react";
import { useNotifications } from "@/hooks/use-notifications";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";

export default function HostDashboardPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [generatingNotifications, setGeneratingNotifications] = useState(false);

  const {
    notifications,
    unreadCount,
    refresh: refreshNotifications,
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

  const handleGenerateSmartNotifications = async () => {
    setGeneratingNotifications(true);

    try {
      const response = await fetch("/api/notifications/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId: user?.id }),
      });

      if (response.ok) {
        toast({
          title: "Smart Notifications Generated",
          description:
            "New insights and alerts have been created based on your property data.",
          duration: 5000,
        });

        // Refresh notifications to show new ones
        setTimeout(() => {
          refreshNotifications();
        }, 1000);
      } else {
        throw new Error("Failed to generate notifications");
      }
    } catch (error) {
      console.error("Error generating notifications:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description:
          "Failed to generate smart notifications. Please try again.",
      });
    } finally {
      setGeneratingNotifications(false);
    }
  };

  if (!user?.is_host) {
    return null;
  }

  // Get recent notifications for dashboard preview
  const recentNotifications = notifications.slice(0, 3);
  const urgentNotifications = notifications.filter(
    (n) => n.priority === "urgent" && !n.isRead
  );

  return (
    <ProtectedRoute>
      <div className="bg-slate-50 min-h-screen">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                Host Dashboard
              </h1>
              <p className="text-slate-600 mt-1">
                Welcome back! Here&apos;s what&apos;s happening with your
                properties.
              </p>
            </div>

            <Button
              onClick={handleGenerateSmartNotifications}
              disabled={generatingNotifications}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {generatingNotifications ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Zap className="w-4 h-4 mr-2" />
              )}
              Generate Smart Alerts
            </Button>
          </div>

          {/* Urgent Alerts */}
          {urgentNotifications.length > 0 && (
            <Card className="mb-6 border-red-200 bg-red-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-red-800">
                  <AlertCircle className="h-5 w-5" />
                  Urgent Alerts
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {urgentNotifications.map((notification) => (
                    <div
                      key={notification.id}
                      className="flex items-center justify-between p-3 bg-white rounded-lg border border-red-200"
                    >
                      <div>
                        <p className="font-medium text-red-900">
                          {notification.title}
                        </p>
                        <p className="text-sm text-red-700">
                          {notification.message}
                        </p>
                      </div>
                      {notification.actionUrl && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => router.push(notification.actionUrl!)}
                        >
                          {notification.actionLabel || "View"}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">
                      Active Properties
                    </p>
                    <p className="text-2xl font-bold text-slate-900">3</p>
                  </div>
                  <Home className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">
                      This Month&apos;s Revenue
                    </p>
                    <p className="text-2xl font-bold text-slate-900">$8,450</p>
                  </div>
                  <DollarSign className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">
                      Upcoming Check-ins
                    </p>
                    <p className="text-2xl font-bold text-slate-900">5</p>
                  </div>
                  <Calendar className="h-8 w-8 text-purple-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">
                      Active Guests
                    </p>
                    <p className="text-2xl font-bold text-slate-900">7</p>
                  </div>
                  <Users className="h-8 w-8 text-orange-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Notifications */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="h-5 w-5" />
                    Recent Notifications
                  </CardTitle>
                  {unreadCount > 0 && (
                    <Badge variant="destructive">{unreadCount}</Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {recentNotifications.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">
                    <Bell className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                    <p>No recent notifications</p>
                    <p className="text-sm">
                      Generate smart alerts to get insights about your
                      properties
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentNotifications.map((notification) => (
                      <div
                        key={notification.id}
                        className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg"
                      >
                        <div
                          className={`w-2 h-2 rounded-full mt-2 ${!notification.isRead ? "bg-blue-500" : "bg-slate-300"}`}
                        />
                        <div className="flex-1">
                          <p className="font-medium text-sm">
                            {notification.title}
                          </p>
                          <p className="text-xs text-slate-600 mt-1">
                            {notification.message}
                          </p>
                          <Badge variant="outline" className="text-xs mt-2">
                            {notification.category.replace("_", " ")}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-4 pt-4 border-t">
                  <Link href="/host/notifications">
                    <Button variant="outline" size="sm" className="w-full">
                      View All Notifications
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  <Link href="/host/calendar">
                    <Button
                      variant="outline"
                      className="w-full h-20 flex flex-col gap-2"
                    >
                      <Calendar className="h-6 w-6" />
                      <span className="text-sm">Manage Calendar</span>
                    </Button>
                  </Link>

                  <Link href="/host/earnings">
                    <Button
                      variant="outline"
                      className="w-full h-20 flex flex-col gap-2"
                    >
                      <DollarSign className="h-6 w-6" />
                      <span className="text-sm">View Analytics</span>
                    </Button>
                  </Link>

                  <Link href="/host/properties">
                    <Button
                      variant="outline"
                      className="w-full h-20 flex flex-col gap-2"
                    >
                      <Home className="h-6 w-6" />
                      <span className="text-sm">My Properties</span>
                    </Button>
                  </Link>

                  <Button
                    variant="outline"
                    className="w-full h-20 flex flex-col gap-2"
                    onClick={handleGenerateSmartNotifications}
                    disabled={generatingNotifications}
                  >
                    {generatingNotifications ? (
                      <RefreshCw className="h-6 w-6 animate-spin" />
                    ) : (
                      <Zap className="h-6 w-6" />
                    )}
                    <span className="text-sm">Smart Alerts</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Smart Notifications Info */}
          <Card className="mt-6 bg-blue-50 border-blue-200">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <Zap className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-blue-900 mb-2">
                    Smart Notifications & Alerts
                  </h3>
                  <p className="text-blue-800 text-sm mb-3">
                    Get intelligent insights about your properties including
                    price optimization suggestions, calendar gap alerts,
                    maintenance reminders, and revenue milestones.
                  </p>
                  <ul className="text-blue-700 text-sm space-y-1">
                    <li>• Upcoming check-in and check-out reminders</li>
                    <li>• Price optimization based on market data</li>
                    <li>• Calendar gap detection for better bookings</li>
                    <li>• Revenue milestone celebrations</li>
                    <li>• Seasonal pricing recommendations</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </ProtectedRoute>
  );
}
