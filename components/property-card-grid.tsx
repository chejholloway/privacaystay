import Link from 'next/link';
import Image from 'next/image';
import { Property } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Star, MapPin, Users, Bed, Bath } from 'lucide-react';

interface PropertyCardGridProps {
  property: Property;
  priority?: boolean;
}

export function PropertyCardGrid({ property, priority = false }: PropertyCardGridProps) {
  const images = property.images as string[];
  const mainImage = images && images.length > 0 ? images[0] : 'https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=800';

  return (
    <Link href={`/properties/${property.id}`}>
      <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer group h-full">
        <div className="relative h-48 w-full overflow-hidden">
          <Image
            src={mainImage}
            alt={property.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            priority={priority}
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            quality={75}
          />
          {property.average_rating && (
            <div className="absolute top-3 right-3 bg-white px-2 py-1 rounded-full flex items-center space-x-1 shadow-md">
              <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
              <span className="text-xs font-semibold">{property.average_rating.toFixed(1)}</span>
            </div>
          )}
          {property.amenities && (property.amenities as string[]).includes('WiFi') && (
            <div className="absolute top-3 left-3">
              <Badge variant="secondary" className="text-xs bg-white/90 text-slate-700">
                WiFi
              </Badge>
            </div>
          )}
        </div>
        
        <CardContent className="p-4 flex-1 flex flex-col">
          <div className="flex items-start justify-between mb-2">
            <h3 className="font-semibold text-base line-clamp-1 flex-1 mr-2">{property.title}</h3>
            <div className="text-right">
              <p className="text-base font-bold whitespace-nowrap">
                ${property.price_per_night}
              </p>
              <p className="text-xs text-slate-500">/night</p>
            </div>
          </div>
          
          <div className="flex items-center text-slate-600 mb-3">
            <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
            <span className="text-xs line-clamp-1">{property.city}, {property.state}</span>
          </div>
          
          <div className="flex items-center justify-between text-xs text-slate-600 mt-auto">
            <div className="flex items-center space-x-3">
              <div className="flex items-center">
                <Users className="h-3 w-3 mr-1" />
                <span>{property.max_guests}</span>
              </div>
              <div className="flex items-center">
                <Bed className="h-3 w-3 mr-1" />
                <span>{property.bedrooms}</span>
              </div>
              <div className="flex items-center">
                <Bath className="h-3 w-3 mr-1" />
                <span>{property.bathrooms}</span>
              </div>
            </div>
            {property.review_count && property.review_count > 0 && (
              <span className="text-slate-500">
                ({property.review_count} reviews)
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}