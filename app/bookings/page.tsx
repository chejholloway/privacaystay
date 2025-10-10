'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/protected-route';
import { Navbar } from '@/components/navbar';
import { Booking } from '@/types';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/auth-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, MapPin, Users } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function BookingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [guestBookings, setGuestBookings] = useState<Booking[]>([]);
  const [hostBookings, setHostBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadBookings();
    }
  }, [user]);

  async function loadBookings() {
    try {
      const { data: guestData, error: guestError } = await supabase
        .from('bookings')
        .select(`
          *,
          property:properties(*)
        `)
        .eq('guest_id', user!.id)
        .order('created_at', { ascending: false });

      if (guestError) throw guestError;
      setGuestBookings(guestData as Booking[]);

      if (user?.is_host) {
        const { data: hostData, error: hostError } = await supabase
          .from('bookings')
          .select(`
            *,
            property:properties!inner(*),
            guest:profiles!bookings_guest_id_fkey(*)
          `)
          .eq('property.host_id', user.id)
          .order('created_at', { ascending: false });

        if (hostError) throw hostError;
        setHostBookings(hostData as Booking[]);
      }
    } catch (error) {
      console.error('Error loading bookings:', error);
    } finally {
      setLoading(false);
    }
  }

  async function updateBookingStatus(bookingId: string, status: string) {
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status })
        .eq('id', bookingId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: `Booking ${status}`,
      });

      loadBookings();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to update booking',
      });
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'confirmed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'completed':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-slate-100 text-slate-800';
    }
  }

  function BookingCard({ booking, isHost }: { booking: Booking; isHost: boolean }) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <Link
                href={`/properties/${booking.property_id}`}
                className="text-xl font-semibold hover:underline"
              >
                {booking.property?.title}
              </Link>
              <div className="flex items-center text-slate-600 mt-1">
                <MapPin className="h-4 w-4 mr-1" />
                <span className="text-sm">
                  {booking.property?.city}, {booking.property?.state}
                </span>
              </div>
            </div>
            <Badge className={getStatusColor(booking.status)}>{booking.status}</Badge>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="flex items-center text-sm text-slate-600">
              <Calendar className="h-4 w-4 mr-2" />
              <div>
                <p className="font-medium">Check-in</p>
                <p>{new Date(booking.check_in).toLocaleDateString()}</p>
              </div>
            </div>
            <div className="flex items-center text-sm text-slate-600">
              <Calendar className="h-4 w-4 mr-2" />
              <div>
                <p className="font-medium">Check-out</p>
                <p>{new Date(booking.check_out).toLocaleDateString()}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center text-sm text-slate-600 mb-4">
            <Users className="h-4 w-4 mr-2" />
            <span>{booking.guests} guests</span>
          </div>

          {isHost && booking.guest && (
            <p className="text-sm text-slate-600 mb-4">
              Guest: {booking.guest.full_name}
            </p>
          )}

          {booking.special_requests && (
            <div className="mb-4 p-3 bg-slate-50 rounded">
              <p className="text-sm font-medium mb-1">Special Requests:</p>
              <p className="text-sm text-slate-600">{booking.special_requests}</p>
            </div>
          )}

          <div className="flex items-center justify-between">
            <p className="text-lg font-bold">${booking.total_price}</p>
            <div className="flex gap-2">
              {isHost && booking.status === 'pending' && (
                <>
                  <Button
                    size="sm"
                    onClick={() => updateBookingStatus(booking.id, 'confirmed')}
                  >
                    Confirm
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => updateBookingStatus(booking.id, 'cancelled')}
                  >
                    Decline
                  </Button>
                </>
              )}
              {!isHost && booking.status === 'pending' && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateBookingStatus(booking.id, 'cancelled')}
                >
                  Cancel Request
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50">
        <Navbar />

        <div className="container mx-auto px-4 py-8">
          <h1 className="text-4xl font-bold mb-8">My Bookings</h1>

          {user?.is_host ? (
            <Tabs defaultValue="guest">
              <TabsList>
                <TabsTrigger value="guest">My Trips</TabsTrigger>
                <TabsTrigger value="host">As Host</TabsTrigger>
              </TabsList>

              <TabsContent value="guest" className="mt-6">
                {loading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="animate-pulse bg-white p-6 rounded-lg">
                        <div className="h-6 bg-slate-200 rounded w-1/3 mb-4"></div>
                        <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                      </div>
                    ))}
                  </div>
                ) : guestBookings.length === 0 ? (
                  <Card>
                    <CardContent className="p-12 text-center">
                      <p className="text-slate-500 mb-4">No bookings yet</p>
                      <Link href="/">
                        <Button>Browse Properties</Button>
                      </Link>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {guestBookings.map((booking) => (
                      <BookingCard key={booking.id} booking={booking} isHost={false} />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="host" className="mt-6">
                {loading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="animate-pulse bg-white p-6 rounded-lg">
                        <div className="h-6 bg-slate-200 rounded w-1/3 mb-4"></div>
                        <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                      </div>
                    ))}
                  </div>
                ) : hostBookings.length === 0 ? (
                  <Card>
                    <CardContent className="p-12 text-center">
                      <p className="text-slate-500 mb-4">No bookings for your properties yet</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {hostBookings.map((booking) => (
                      <BookingCard key={booking.id} booking={booking} isHost={true} />
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          ) : (
            <>
              {loading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="animate-pulse bg-white p-6 rounded-lg">
                      <div className="h-6 bg-slate-200 rounded w-1/3 mb-4"></div>
                      <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                    </div>
                  ))}
                </div>
              ) : guestBookings.length === 0 ? (
                <Card>
                  <CardContent className="p-12 text-center">
                    <p className="text-slate-500 mb-4">No bookings yet</p>
                    <Link href="/">
                      <Button>Browse Properties</Button>
                    </Link>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {guestBookings.map((booking) => (
                    <BookingCard key={booking.id} booking={booking} isHost={false} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
