"use client";

import { useEffect, useRef, useState } from "react";
import { useAnnounce } from "@/hooks/use-announce";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Bell,
  BellRing,
  Check,
  Archive,
  Calendar,
  DollarSign,
  Wrench,
  MessageSquare,
  TrendingUp,
  AlertCircle,
} from "lucide-react";
import { Notification } from "@/lib/notification-service";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

interface NotificationBellProps {
  notifications: Notification[];
  unreadCount: number;
  onMarkAsRead: (notificationId: string) => void;
  onArchive: (notificationId: string) => void;
  onViewAll: () => void;
  className?: string;
}

const categoryIcons = {
  bookings: Calendar,
  revenue: DollarSign,
  maintenance: Wrench,
  marketing: TrendingUp,
  guest_communication: MessageSquare,
  system: AlertCircle,
};

const categoryColors = {
  bookings: "bg-blue-100 text-blue-700",
  revenue: "bg-green-100 text-green-700",
  maintenance: "bg-orange-100 text-orange-700",
  marketing: "bg-purple-100 text-purple-700",
  guest_communication: "bg-pink-100 text-pink-700",
  system: "bg-gray-100 text-gray-700",
};

const priorityColors = {
  low: "border-l-gray-300",
  medium: "border-l-blue-500",
  high: "border-l-orange-500",
  urgent: "border-l-red-500",
};

function NotificationItem({
  notification,
  onMarkAsRead,
  onArchive,
}: {
  notification: Notification;
  onMarkAsRead: (id: string) => void;
  onArchive: (id: string) => void;
  compact?: boolean;
}) {
  const Icon = categoryIcons[notification.category];

  return (
    <div
      className={cn(
        "p-3 border-l-4 hover:bg-slate-50 transition-colors",
        priorityColors[notification.priority],
        !notification.isRead && "bg-blue-50"
      )}
    >
      <div className="flex items-start gap-2">
        <div
          className={cn(
            "w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0",
            categoryColors[notification.category]
          )}
        >
          <Icon className="h-3 w-3" />
        </div>

        <div className="flex-1 min-w-0">
          <h4
            className={cn(
              "text-sm font-medium text-slate-900 line-clamp-1",
              !notification.isRead && "font-semibold"
            )}
          >
            {notification.title}
          </h4>
          <p className="text-xs text-slate-600 mt-1 line-clamp-2">
            {notification.message}
          </p>

          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-slate-500">
              {formatDistanceToNow(new Date(notification.createdAt), {
                addSuffix: true,
              })}
            </span>

            <div className="flex items-center gap-1">
              {!notification.isRead && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs"
                  aria-label="Mark as read"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMarkAsRead(notification.id);
                  }}
                >
                  <Check className="h-3 w-3" />
                </Button>
              )}

              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                aria-label="Archive notification"
                onClick={(e) => {
                  e.stopPropagation();
                  onArchive(notification.id);
                }}
              >
                <Archive className="h-3 w-3" />
              </Button>
            </div>
          </div>

          {!notification.isRead && (
            <div className="absolute top-3 right-3 w-2 h-2 bg-blue-500 rounded-full" />
          )}
        </div>
      </div>

      {notification.actionUrl && notification.actionLabel && (
        <div className="mt-2 pl-8">
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            onClick={() => (window.location.href = notification.actionUrl!)}
          >
            {notification.actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

export function NotificationBell({
  notifications,
  unreadCount,
  onMarkAsRead,
  onArchive,
  onViewAll,
  className,
}: NotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false);
  const announceMessage = useAnnounce();
  const lastNotificationId = useRef<string | null>(null);
  const didMount = useRef(false);

  // Show only recent notifications in the popover (max 5)
  const recentNotifications = notifications.slice(0, 5);

  // Announce newly arrived notifications (not the initial list)
  useEffect(() => {
    const latest = notifications[0];
    if (!latest) return;
    if (!didMount.current) {
      didMount.current = true;
      lastNotificationId.current = latest.id;
      return;
    }
    if (latest.id === lastNotificationId.current) return;
    lastNotificationId.current = latest.id;
    announceMessage(`New notification: ${latest.title}`);
  }, [notifications, announceMessage]);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn("relative", className)}
          aria-label={
            unreadCount > 0
              ? `Notifications, ${unreadCount} unread`
              : "Notifications"
          }
        >
          {unreadCount > 0 ? (
            <BellRing className="h-5 w-5" />
          ) : (
            <Bell className="h-5 w-5" />
          )}

          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-80 p-0" align="end" sideOffset={5}>
        <div className="p-4 border-b">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Notifications</h3>
            {unreadCount > 0 && (
              <Badge variant="secondary" className="text-xs">
                {unreadCount} unread
              </Badge>
            )}
          </div>
        </div>

        <ScrollArea className="max-h-96">
          {recentNotifications.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <Bell className="h-8 w-8 mx-auto mb-2 text-slate-300" />
              <p className="text-sm">No notifications</p>
            </div>
          ) : (
            <div className="space-y-1">
              {recentNotifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onMarkAsRead={onMarkAsRead}
                  onArchive={onArchive}
                  compact={true}
                />
              ))}
            </div>
          )}
        </ScrollArea>

        {notifications.length > 0 && (
          <div className="p-3 border-t">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => {
                setIsOpen(false);
                onViewAll();
              }}
            >
              View All Notifications
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
