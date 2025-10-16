"use client";

import Link from "next/link";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Chrome as Home,
  MessageSquare,
  Calendar,
  Settings,
  LogOut,
  Shield,
  Heart,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { useNotifications } from "@/hooks/use-notifications";
import { useMessaging } from "@/hooks/use-messaging";
import { ClientOnly } from "@/components/client-only";

interface User {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  is_host?: boolean;
  is_admin?: boolean;
}

interface HeaderProps {
  user?: User;
  currentPath?: string;
}

export function Header({
  user: propUser,
  currentPath: _currentPath,
}: HeaderProps = {}) {
  const { user: contextUser, signOut } = useAuth();
  const user = (propUser || contextUser) as User;
  const router = useRouter();

  // Load notifications for hosts
  const { notifications, unreadCount, markAsRead, archiveNotification } =
    useNotifications({
      userId: user?.id || "",
      autoLoad: user?.is_host || false,
      realTimeUpdates: user?.is_host || false,
    });

  // Load messaging for all users
  const { totalUnreadCount: messageUnreadCount } = useMessaging({
    userId: user?.id || "",
    autoLoad: !!user,
    realTimeUpdates: !!user,
  });

  async function handleSignOut() {
    await signOut();
    router.push("/login");
  }

  const handleViewAllNotifications = () => {
    router.push("/host/notifications");
  };

  return (
    <nav className="border-b bg-white">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2">
            <div className="bg-blue-600 p-2 rounded-lg">
              <Home className="h-6 w-6 text-white" />
            </div>
            <span className="font-bold text-xl">Private Stays</span>
          </Link>

          <div className="flex items-center space-x-4">
            <Link href="/search">
              <Button variant="ghost">Search</Button>
            </Link>
            {user?.is_host && (
              <Link href="/host/properties">
                <Button variant="ghost">Your Listings</Button>
              </Link>
            )}
            <Link href="/favorites">
              <Button variant="ghost" size="icon" title="Wishlist">
                <Heart className="h-5 w-5" />
              </Button>
            </Link>
            <Link href="/bookings">
              <Button variant="ghost" size="icon" title="Bookings">
                <Calendar className="h-5 w-5" />
              </Button>
            </Link>
            <Link href="/messages">
              <Button
                variant="ghost"
                size="icon"
                title="Messages"
                className="relative"
              >
                <MessageSquare className="h-5 w-5" />
                <ClientOnly>
                  {messageUnreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {messageUnreadCount > 99 ? "99+" : messageUnreadCount}
                    </span>
                  )}
                </ClientOnly>
              </Button>
            </Link>

            {/* Notification Bell for Hosts */}
            {user?.is_host && (
              <ClientOnly fallback={<div className="w-10 h-10" />}>
                <NotificationBell
                  notifications={notifications}
                  unreadCount={unreadCount}
                  onMarkAsRead={markAsRead}
                  onArchive={archiveNotification}
                  onViewAll={handleViewAllNotifications}
                />
              </ClientOnly>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-10 w-10 rounded-full"
                >
                  <Avatar>
                    <AvatarImage
                      src={user?.avatar_url || ""}
                      alt={user?.full_name}
                    />
                    <AvatarFallback>
                      {user?.full_name
                        ?.split(" ")
                        .map((n: string) => n[0])
                        .join("") || "U"}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {user?.full_name}
                    </p>
                    <p className="text-xs leading-none text-slate-500">
                      {user?.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile" className="cursor-pointer">
                    <Settings className="mr-2 h-4 w-4" />
                    Profile Settings
                  </Link>
                </DropdownMenuItem>
                {user?.is_admin && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin" className="cursor-pointer">
                      <Shield className="mr-2 h-4 w-4" />
                      Admin Dashboard
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleSignOut}
                  className="cursor-pointer"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </nav>
  );
}
