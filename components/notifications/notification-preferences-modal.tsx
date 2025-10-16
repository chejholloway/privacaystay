"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Bell,
  Mail,
  Smartphone,
  MessageSquare,
  Calendar,
  DollarSign,
  Wrench,
  TrendingUp,
  AlertCircle,
  Clock,
} from "lucide-react";
import { NotificationPreferences } from "@/lib/notification-service";

interface NotificationPreferencesModalProps {
  preferences: NotificationPreferences;
  onSave: (preferences: Partial<NotificationPreferences>) => void;
  onClose: () => void;
}

export function NotificationPreferencesModal({
  preferences,
  onSave,
  onClose,
}: NotificationPreferencesModalProps) {
  const [localPreferences, setLocalPreferences] =
    useState<NotificationPreferences>(preferences);

  const handleSave = () => {
    onSave(localPreferences);
    onClose();
  };

  const updatePreference = (
    key: keyof NotificationPreferences,
    value: unknown
  ) => {
    setLocalPreferences((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const updateCategoryPreference = (
    category: keyof NotificationPreferences["categories"],
    enabled: boolean
  ) => {
    setLocalPreferences((prev) => ({
      ...prev,
      categories: {
        ...prev.categories,
        [category]: enabled,
      },
    }));
  };

  const updateQuietHours = (
    key: keyof NotificationPreferences["quietHours"],
    value: unknown
  ) => {
    setLocalPreferences((prev) => ({
      ...prev,
      quietHours: {
        ...prev.quietHours,
        [key]: value,
      },
    }));
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notification Preferences
          </DialogTitle>
          <DialogDescription>
            Customize how and when you receive notifications about your
            properties and bookings.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Delivery Methods */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Delivery Methods</h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-slate-500" />
                  <Label htmlFor="email-notifications">
                    Email Notifications
                  </Label>
                </div>
                <Switch
                  id="email-notifications"
                  checked={localPreferences.emailNotifications}
                  onCheckedChange={(checked) =>
                    updatePreference("emailNotifications", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-slate-500" />
                  <Label htmlFor="push-notifications">Push Notifications</Label>
                </div>
                <Switch
                  id="push-notifications"
                  checked={localPreferences.pushNotifications}
                  onCheckedChange={(checked) =>
                    updatePreference("pushNotifications", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-slate-500" />
                  <Label htmlFor="sms-notifications">SMS Notifications</Label>
                </div>
                <Switch
                  id="sms-notifications"
                  checked={localPreferences.smsNotifications}
                  onCheckedChange={(checked) =>
                    updatePreference("smsNotifications", checked)
                  }
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Notification Categories */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Notification Categories</h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-blue-500" />
                  <div>
                    <Label htmlFor="bookings">Bookings</Label>
                    <p className="text-sm text-slate-500">
                      New bookings, check-ins, cancellations
                    </p>
                  </div>
                </div>
                <Switch
                  id="bookings"
                  checked={localPreferences.categories.bookings}
                  onCheckedChange={(checked) =>
                    updateCategoryPreference("bookings", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-green-500" />
                  <div>
                    <Label htmlFor="revenue">Revenue</Label>
                    <p className="text-sm text-slate-500">
                      Payments, pricing alerts, milestones
                    </p>
                  </div>
                </div>
                <Switch
                  id="revenue"
                  checked={localPreferences.categories.revenue}
                  onCheckedChange={(checked) =>
                    updateCategoryPreference("revenue", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-orange-500" />
                  <div>
                    <Label htmlFor="maintenance">Maintenance</Label>
                    <p className="text-sm text-slate-500">
                      Cleaning, repairs, inspections
                    </p>
                  </div>
                </div>
                <Switch
                  id="maintenance"
                  checked={localPreferences.categories.maintenance}
                  onCheckedChange={(checked) =>
                    updateCategoryPreference("maintenance", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-purple-500" />
                  <div>
                    <Label htmlFor="marketing">Marketing</Label>
                    <p className="text-sm text-slate-500">
                      Market trends, competitor alerts
                    </p>
                  </div>
                </div>
                <Switch
                  id="marketing"
                  checked={localPreferences.categories.marketing}
                  onCheckedChange={(checked) =>
                    updateCategoryPreference("marketing", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-pink-500" />
                  <div>
                    <Label htmlFor="guest-communication">
                      Guest Communication
                    </Label>
                    <p className="text-sm text-slate-500">
                      Messages, reviews, inquiries
                    </p>
                  </div>
                </div>
                <Switch
                  id="guest-communication"
                  checked={localPreferences.categories.guest_communication}
                  onCheckedChange={(checked) =>
                    updateCategoryPreference("guest_communication", checked)
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-gray-500" />
                  <div>
                    <Label htmlFor="system">System</Label>
                    <p className="text-sm text-slate-500">
                      Platform updates, security alerts
                    </p>
                  </div>
                </div>
                <Switch
                  id="system"
                  checked={localPreferences.categories.system}
                  onCheckedChange={(checked) =>
                    updateCategoryPreference("system", checked)
                  }
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Frequency */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Notification Frequency</h3>

            <div className="space-y-2">
              <Label htmlFor="frequency">
                How often would you like to receive notifications?
              </Label>
              <Select
                value={localPreferences.frequency}
                onValueChange={(value) => updatePreference("frequency", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="immediate">Immediate</SelectItem>
                  <SelectItem value="hourly">Hourly digest</SelectItem>
                  <SelectItem value="daily">Daily digest</SelectItem>
                  <SelectItem value="weekly">Weekly digest</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          {/* Quiet Hours */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-slate-500" />
              <h3 className="text-lg font-medium">Quiet Hours</h3>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="quiet-hours">Enable quiet hours</Label>
                <Switch
                  id="quiet-hours"
                  checked={localPreferences.quietHours.enabled}
                  onCheckedChange={(checked) =>
                    updateQuietHours("enabled", checked)
                  }
                />
              </div>

              {localPreferences.quietHours.enabled && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="start-time">Start time</Label>
                    <Input
                      id="start-time"
                      type="time"
                      value={localPreferences.quietHours.startTime}
                      onChange={(e) =>
                        updateQuietHours("startTime", e.target.value)
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="end-time">End time</Label>
                    <Input
                      id="end-time"
                      type="time"
                      value={localPreferences.quietHours.endTime}
                      onChange={(e) =>
                        updateQuietHours("endTime", e.target.value)
                      }
                    />
                  </div>
                </div>
              )}

              {localPreferences.quietHours.enabled && (
                <p className="text-sm text-slate-500">
                  You won&apos;t receive notifications between{" "}
                  {localPreferences.quietHours.startTime} and{" "}
                  {localPreferences.quietHours.endTime}
                </p>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save Preferences</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
