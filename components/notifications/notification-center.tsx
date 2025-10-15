'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Bell, 
  BellRing, 
  Check, 
  CheckCheck, 
  Archive, 
  Settings,
  Calendar,
  DollarSign,
  Wrench,
  MessageSquare,
  TrendingUp,
  AlertCircle,
  Clock,
  X
} from 'lucide-react';
import { 
  Notification, 
  NotificationCategory,
  NotificationPreferences 
} from '@/lib/notification-service';
import { cn } from '@/lib/utils';
import { format, formatDistanceToNow } from 'date-fns';
import { NotificationPreferencesModal } from './notification-preferences-modal';

interface NotificationCenterProps {
  notifications: Notification[];
  unreadCount: number;
  preferences: NotificationPreferences | null;
  loading?: boolean;
  onMarkAsRead: (notificationId: string) => void;
  onMarkAllAsRead: () => void;
  onArchive: (notificationId: string) => void;
  onUpdatePreferences: (preferences: Partial<NotificationPreferences>) => void;
  className?: string;
}

const categoryIcons = {
  bookings: Calendar,
  revenue: DollarSign,
  maintenance: Wrench,
  marketing: TrendingUp,
  guest_communication: MessageSquare,
  system: AlertCircle
};

const categoryColors = {
  bookings: 'bg-blue-100 text-blue-700',
  revenue: 'bg-green-100 text-green-700',
  maintenance: 'bg-orange-100 text-orange-700',
  marketing: 'bg-purple-100 text-purple-700',
  guest_communication: 'bg-pink-100 text-pink-700',
  system: 'bg-gray-100 text-gray-700'
};

const priorityColors = {
  low: 'border-l-gray-300',
  medium: 'border-l-blue-500',
  high: 'border-l-orange-500',
  urgent: 'border-l-red-500'
};

function NotificationItem({ 
  notification, 
  onMarkAsRead, 
  onArchive 
}: { 
  notification: Notification;
  onMarkAsRead: (id: string) => void;
  onArchive: (id: string) => void;
}) {
  const Icon = categoryIcons[notification.category];
  
  return (
    <div className={cn(
      'p-4 border-l-4 bg-white hover:bg-slate-50 transition-colors',
      priorityColors[notification.priority],
      !notification.isRead && 'bg-blue-50'
    )}>
      <div className="flex items-start gap-3">
        <div className={cn(
          'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
          categoryColors[notification.category]
        )}>
          <Icon className="h-4 w-4" />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <h4 className={cn(
                'text-sm font-medium text-slate-900',
                !notification.isRead && 'font-semibold'
              )}>
                {notification.title}
              </h4>
              <p className="text-sm text-slate-600 mt-1">
                {notification.message}
              </p>
              
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline" className="text-xs">
                  {notification.category.replace('_', ' ')}
                </Badge>
                <span className="text-xs text-slate-500">
                  {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                </span>
                {notification.priority === 'urgent' && (
                  <Badge variant="destructive" className="text-xs">
                    Urgent
                  </Badge>
                )}
              </div>
            </div>
            
            {!notification.isRead && (
              <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1" />
            )}
          </div>
          
          <div className="flex items-center gap-2 mt-3">
            {notification.actionUrl && notification.actionLabel && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => window.location.href = notification.actionUrl!}
              >
                {notification.actionLabel}
              </Button>
            )}
            
            {!notification.isRead && (
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => onMarkAsRead(notification.id)}
              >
                <Check className="h-4 w-4 mr-1" />
                Mark Read
              </Button>
            )}
            
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => onArchive(notification.id)}
            >
              <Archive className="h-4 w-4 mr-1" />
              Archive
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function NotificationCenter({
  notifications,
  unreadCount,
  preferences,
  loading = false,
  onMarkAsRead,
  onMarkAllAsRead,
  onArchive,
  onUpdatePreferences,
  className
}: NotificationCenterProps) {
  const [selectedCategory, setSelectedCategory] = useState<NotificationCategory | 'all'>('all');
  const [showPreferences, setShowPreferences] = useState(false);

  const filteredNotifications = selectedCategory === 'all' 
    ? notifications 
    : notifications.filter(n => n.category === selectedCategory);

  const categoryCounts = notifications.reduce((acc, notification) => {
    acc[notification.category] = (acc[notification.category] || 0) + 1;
    return acc;
  }, {} as Record<NotificationCategory, number>);

  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-8 h-8 bg-slate-200 rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className={className}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CardTitle className="flex items-center gap-2">
                <BellRing className="h-5 w-5" />
                Notifications
              </CardTitle>
              {unreadCount > 0 && (
                <Badge variant="destructive" className="text-xs">
                  {unreadCount}
                </Badge>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={onMarkAllAsRead}
                >
                  <CheckCheck className="h-4 w-4 mr-1" />
                  Mark All Read
                </Button>
              )}
              
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setShowPreferences(true)}
              >
                <Settings className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="p-0">
          <Tabs value={selectedCategory} onValueChange={(value) => setSelectedCategory(value as NotificationCategory | 'all')}>
            <div className="px-6 pb-4">
              <TabsList className="grid w-full grid-cols-4 lg:grid-cols-7">
                <TabsTrigger value="all" className="text-xs">
                  All ({notifications.length})
                </TabsTrigger>
                <TabsTrigger value="bookings" className="text-xs">
                  <Calendar className="h-3 w-3 mr-1" />
                  {categoryCounts.bookings || 0}
                </TabsTrigger>
                <TabsTrigger value="revenue" className="text-xs">
                  <DollarSign className="h-3 w-3 mr-1" />
                  {categoryCounts.revenue || 0}
                </TabsTrigger>
                <TabsTrigger value="maintenance" className="text-xs">
                  <Wrench className="h-3 w-3 mr-1" />
                  {categoryCounts.maintenance || 0}
                </TabsTrigger>
                <TabsTrigger value="marketing" className="text-xs">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  {categoryCounts.marketing || 0}
                </TabsTrigger>
                <TabsTrigger value="guest_communication" className="text-xs">
                  <MessageSquare className="h-3 w-3 mr-1" />
                  {categoryCounts.guest_communication || 0}
                </TabsTrigger>
                <TabsTrigger value="system" className="text-xs">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  {categoryCounts.system || 0}
                </TabsTrigger>
              </TabsList>
            </div>
            
            <ScrollArea className="h-96">
              {filteredNotifications.length === 0 ? (
                <div className="p-8 text-center text-slate-500">
                  <Bell className="h-12 w-12 mx-auto mb-4 text-slate-300" />
                  <p className="text-lg font-medium mb-2">No notifications</p>
                  <p className="text-sm">
                    {selectedCategory === 'all' 
                      ? "You're all caught up!" 
                      : `No ${selectedCategory.replace('_', ' ')} notifications`
                    }
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredNotifications.map((notification) => (
                    <NotificationItem
                      key={notification.id}
                      notification={notification}
                      onMarkAsRead={onMarkAsRead}
                      onArchive={onArchive}
                    />
                  ))}
                </div>
              )}
            </ScrollArea>
          </Tabs>
        </CardContent>
      </Card>

      {showPreferences && preferences && (
        <NotificationPreferencesModal
          preferences={preferences}
          onSave={onUpdatePreferences}
          onClose={() => setShowPreferences(false)}
        />
      )}
    </>
  );
}