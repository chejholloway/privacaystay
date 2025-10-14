'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { ProtectedRoute } from '@/components/protected-route';
import { Property, Review } from '@/types';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { MapPin, Users, Bed, Bath, Star, Calendar } from 'lucide-react';
import { BookingModal } from '@/components/booking-modal';
import { FavoritesButton } from '@/components/favorites-button';

export default function PropertyDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [property, setProperty] = useState<Property | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBookingModal, setShowBookingModal] = useState(false);

  useEffect(() => {
    if (params.id) {
      loadProperty(params.id as string);
      loadReviews(params.id as string);
    }
  }, [params.id]);

  async function loadProperty(id: string) {
    // Check if we're in development mode with mock auth
    const mockUser = localStorage.getItem('mock_user');
    
    if (mockUser) {
      // Use mock data directly
      const { mockProperties } = await import('@/lib/mock-auth');
      const mockProperty = mockProperties.find(p => p.id === id);
      if (mockProperty) {
        setProperty(mockProperty as Property);
      } else {
        router.push('/');
      }
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('properties')
        .select(`
          *,
          host:profiles!properties_host_id_fkey(*)
        `)
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        router.push('/');
        return;
      }

      const { data: reviewsData } = await supabase
        .from('reviews')
        .select('rating')
        .eq('property_id', id)
        .eq('review_type', 'guest_to_host');

      const ratings = reviewsData || [];
      const average_rating = ratings.length > 0
        ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
        : null;

      setProperty({
        ...data,
        average_rating,
        review_count: ratings.length,
      } as Property);
    } catch (error) {
      console.error('Error loading property:', error);
      // Fallback to mock data
      const { mockProperties } = await import('@/lib/mock-auth');
      const mockProperty = mockProperties.find(p => p.id === id);
      if (mockProperty) {
        setProperty(mockProperty as Property);
      } else {
        router.push('/');
      }
    } finally {
      setLoading(false);
    }
  }

  async function loadReviews(propertyId: string) {
    // Check if we're in development mode with mock auth
    const mockUser = localStorage.getItem('mock_user');
    
    if (mockUser) {
      // Use mock reviews data
      const mockReviews = [
        {
          id: '1',
          rating: 5,
          comment: 'Amazing property! Perfect location and great amenities.',
          created_at: new Date().toISOString(),
          reviewer: {
            full_name: 'Demo Guest',
            avatar_url: null
          }
        },
        {
          id: '2',
          rating: 4,
          comment: 'Really enjoyed our stay. Would definitely come back!',
          created_at: new Date(Date.now() - 86400000).toISOString(),
          reviewer: {
            full_name: 'Another Guest',
            avatar_url: null
          }
        }
      ];
      setReviews(mockReviews as Review[]);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('reviews')
        .select(`
          *,
          reviewer:profiles!reviews_reviewer_id_fkey(*)
        `)
        .eq('property_id', propertyId)
        .eq('review_type', 'guest_to_host')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReviews(data as Review[]);
    } catch (error) {
      console.error('Error loading reviews:', error);
      // Fallback to mock reviews
      const mockReviews = [
        {
          id: '1',
          rating: 5,
          comment: 'Amazing property! Perfect location and great amenities.',
          created_at: new Date().toISOString(),
          reviewer: {
            full_name: 'Demo Guest',
            avatar_url: null
          }
        }
      ];
      setReviews(mockReviews as Review[]);
    }
  }

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="bg-slate-50">
          <div className="container mx-auto px-4 py-8">
            <div className="animate-pulse space-y-4">
              <div className="h-96 bg-slate-200 rounded-lg"></div>
              <div className="h-8 bg-slate-200 rounded w-3/4"></div>
              <div className="h-4 bg-slate-200 rounded w-1/2"></div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  if (!property) {
    return null;
  }

  const images = property.images as string[];
  const amenities = property.amenities as string[];
  const isOwner = user?.id === property.host_id;

  return (
    <ProtectedRoute>
      <div className="bg-slate-50">
        <div className="container mx-auto px-4 py-8">
          <div className="mb-6">
            <div className="flex items-start justify-between mb-2">
              <h1 className="text-4xl font-bold">{property.title}</h1>
              <FavoritesButton 
                propertyId={property.id} 
                size="lg"
                showText
                variant="outline"
                className="ml-4"
              />
            </div>
            <div className="flex items-center gap-4 text-slate-600">
              <div className="flex items-center">
                <MapPin className="h-5 w-5 mr-1" />
                {property.city}, {property.state}, {property.country}
              </div>
              {property.average_rating && (
                <div className="flex items-center">
                  <Star className="h-5 w-5 mr-1 fill-yellow-400 text-yellow-400" />
                  {property.average_rating.toFixed(1)} ({property.review_count} reviews)
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                {images && images.length > 0 ? (
                  <>
                    <div className="col-span-2 relative h-96 rounded-lg overflow-hidden">
                      <Image
                        src={images[0]}
                        alt={property.title}
                        fill
                        className="object-cover"
                      />
                    </div>
                    {images.slice(1, 5).map((image, index) => (
                      <div key={index} className="relative h-48 rounded-lg overflow-hidden">
                        <Image
                          src={image}
                          alt={`${property.title} ${index + 2}`}
                          fill
                          className="object-cover"
                        />
                      </div>
                    ))}
                  </>
                ) : (
                  <div className="col-span-2 relative h-96 rounded-lg overflow-hidden">
                    <Image
                      src="https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=1200"
                      alt={property.title}
                      fill
                      className="object-cover"
                    />
                  </div>
                )}
              </div>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-semibold">Property Details</h2>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div className="flex items-center gap-2">
                      <Users className="h-5 w-5 text-slate-500" />
                      <div>
                        <p className="text-sm text-slate-500">Guests</p>
                        <p className="font-semibold">{property.max_guests}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Bed className="h-5 w-5 text-slate-500" />
                      <div>
                        <p className="text-sm text-slate-500">Bedrooms</p>
                        <p className="font-semibold">{property.bedrooms}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Bath className="h-5 w-5 text-slate-500" />
                      <div>
                        <p className="text-sm text-slate-500">Bathrooms</p>
                        <p className="font-semibold">{property.bathrooms}</p>
                      </div>
                    </div>
                  </div>
                  <Separator className="my-6" />
                  <div>
                    <h3 className="font-semibold mb-2">Description</h3>
                    <p className="text-slate-600 whitespace-pre-line">{property.description}</p>
                  </div>
                </CardContent>
              </Card>

              {amenities && amenities.length > 0 && (
                <Card>
                  <CardContent className="p-6">
                    <h2 className="text-2xl font-semibold mb-4">Amenities</h2>
                    <div className="flex flex-wrap gap-2">
                      {amenities.map((amenity, index) => (
                        <Badge key={index} variant="secondary" className="text-sm px-3 py-1">
                          {amenity}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {reviews.length > 0 && (
                <Card>
                  <CardContent className="p-6">
                    <h2 className="text-2xl font-semibold mb-4">Reviews</h2>
                    <div className="space-y-4">
                      {reviews.map((review) => (
                        <div key={review.id} className="border-b pb-4 last:border-b-0">
                          <div className="flex items-center gap-3 mb-2">
                            <Avatar>
                              <AvatarImage src={review.reviewer?.avatar_url || ''} />
                              <AvatarFallback>
                                {review.reviewer?.full_name.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-semibold">{review.reviewer?.full_name}</p>
                              <div className="flex items-center">
                                {[...Array(5)].map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`h-4 w-4 ${
                                      i < review.rating
                                        ? 'fill-yellow-400 text-yellow-400'
                                        : 'text-slate-300'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
                          {review.comment && <p className="text-slate-600">{review.comment}</p>}
                          <p className="text-sm text-slate-400 mt-2">
                            {new Date(review.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            <div className="lg:col-span-1">
              <Card className="sticky top-4">
                <CardContent className="p-6">
                  <div className="mb-4">
                    <p className="text-3xl font-bold">
                      ${property.price_per_night}
                      <span className="text-lg font-normal text-slate-500">/night</span>
                    </p>
                  </div>

                  {!isOwner && (
                    <Button
                      className="w-full mb-4"
                      size="lg"
                      onClick={() => setShowBookingModal(true)}
                    >
                      <Calendar className="mr-2 h-5 w-5" />
                      Reserve
                    </Button>
                  )}

                  <Separator className="my-4" />

                  <div className="space-y-4">
                    <h3 className="font-semibold">Hosted by</h3>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={property.host?.avatar_url || ''} />
                        <AvatarFallback>
                          {property.host?.full_name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{property.host?.full_name}</p>
                        {property.host?.bio && (
                          <p className="text-sm text-slate-500">{property.host.bio}</p>
                        )}
                      </div>
                    </div>
                    {!isOwner && (
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => router.push(`/messages?userId=${property.host_id}&propertyId=${property.id}`)}
                      >
                        Contact Host
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {showBookingModal && property && (
        <BookingModal
          property={property}
          open={showBookingModal}
          onClose={() => setShowBookingModal(false)}
        />
      )}
    </ProtectedRoute>
  );
}
