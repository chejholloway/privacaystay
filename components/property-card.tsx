import Link from 'next/link';
import Image from 'next/image';
import { Property } from '@/types';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FavoritesButton } from '@/components/favorites-button';
import { Star, MapPin, Users, Bed, Bath } from 'lucide-react';

interface PropertyCardProps {
  property: Property;
}

export function PropertyCard({ property }: PropertyCardProps) {
  const images = property.images as string[];
  const mainImage = images && images.length > 0 ? images[0] : 'https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=800';

  return (
    <Link href={`/properties/${property.id}`}>
      <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-300 cursor-pointer">
        <div className="relative h-64 w-full">
          <Image
            src={mainImage}
            alt={property.title}
            fill
            className="object-cover rounded-t-lg"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
            quality={80}
          />
          <div className="absolute top-3 left-3">
            <FavoritesButton 
              propertyId={property.id} 
              size="sm"
              className="bg-white/90 backdrop-blur-sm hover:bg-white shadow-md"
            />
          </div>
          {property.average_rating && (
            <div className="absolute top-3 right-3 bg-white px-2 py-1 rounded-full flex items-center space-x-1 shadow-md">
              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
              <span className="text-sm font-semibold">{property.average_rating.toFixed(1)}</span>
            </div>
          )}
        </div>
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-2">
            <h3 className="font-semibold text-lg line-clamp-1">{property.title}</h3>
            <p className="text-lg font-bold whitespace-nowrap ml-2">
              ${property.price_per_night}
              <span className="text-sm font-normal text-slate-500">/night</span>
            </p>
          </div>
          <div className="flex items-center text-slate-600 mb-3">
            <MapPin className="h-4 w-4 mr-1" />
            <span className="text-sm">{property.city}, {property.state}</span>
          </div>
          <div className="flex items-center space-x-4 text-sm text-slate-600">
            <div className="flex items-center">
              <Users className="h-4 w-4 mr-1" />
              {property.max_guests}
            </div>
            <div className="flex items-center">
              <Bed className="h-4 w-4 mr-1" />
              {property.bedrooms}
            </div>
            <div className="flex items-center">
              <Bath className="h-4 w-4 mr-1" />
              {property.bathrooms}
            </div>
          </div>
        </CardContent>
        {property.amenities && (property.amenities as string[]).length > 0 && (
          <CardFooter className="px-4 pb-4 pt-0">
            <div className="flex flex-wrap gap-1">
              {(property.amenities as string[]).slice(0, 3).map((amenity, index) => (
                <Badge key={index} variant="secondary" className="text-xs">
                  {amenity}
                </Badge>
              ))}
              {(property.amenities as string[]).length > 3 && (
                <Badge variant="secondary" className="text-xs">
                  +{(property.amenities as string[]).length - 3} more
                </Badge>
              )}
            </div>
          </CardFooter>
        )}
      </Card>
    </Link>
  );
}