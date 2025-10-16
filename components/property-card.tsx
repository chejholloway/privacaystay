import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Property } from "@/types";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { OptimisticFavoritesButton } from "@/components/optimistic-favorites-button";
import { Star, MapPin, Users, Bed, Bath } from "lucide-react";

interface PropertyCardProps {
  property: Property;
  priority?: boolean; // For image loading priority
  index?: number; // Position in grid for optimization
}

export function PropertyCard({
  property,
  priority = false,
  index = 0,
}: PropertyCardProps) {
  const images = property.images as string[];
  // Use a more reliable fallback image
  const [imageSrc, setImageSrc] = useState(
    images && images.length > 0 ? images[0] : "/placeholder-property.svg"
  );

  // Determine if this image should be prioritized (first 6 properties)
  const shouldPrioritize = priority || index < 6;

  // Handle image load errors
  const handleImageError = () => {
    setImageSrc("/placeholder-property.svg");
  };

  return (
    <Link
      href={`/properties/${property.id}`}
      aria-label={`View details for ${property.title} in ${property.city}, ${property.state}. $${property.price_per_night} per night.`}
    >
      <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-300 cursor-pointer focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-offset-2">
        <div className="relative h-64 w-full">
          <Image
            src={imageSrc}
            alt={`${property.title} - Property image showing accommodation in ${property.city}, ${property.state}`}
            fill
            className="object-cover rounded-t-lg"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
            quality={shouldPrioritize ? 90 : 80}
            priority={shouldPrioritize}
            loading={shouldPrioritize ? "eager" : "lazy"}
            onError={handleImageError}
            placeholder="blur"
            blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
          />
          <div className="absolute top-3 left-3">
            <OptimisticFavoritesButton
              propertyId={property.id}
              size="sm"
              className="bg-white/90 backdrop-blur-sm hover:bg-white shadow-md"
            />
          </div>
          {property.average_rating && (
            <div
              className="absolute top-3 right-3 bg-white px-2 py-1 rounded-full flex items-center space-x-1 shadow-md"
              aria-label={`Rating: ${property.average_rating.toFixed(1)} out of 5 stars`}
            >
              <Star
                className="h-4 w-4 fill-yellow-400 text-yellow-400"
                aria-hidden="true"
              />
              <span className="text-sm font-semibold">
                {property.average_rating.toFixed(1)}
              </span>
            </div>
          )}
        </div>
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-2">
            <h3 className="font-semibold text-lg line-clamp-1">
              {property.title}
            </h3>
            <p className="text-lg font-bold whitespace-nowrap ml-2">
              ${property.price_per_night}
              <span className="text-sm font-normal text-slate-500">/night</span>
            </p>
          </div>
          <div className="flex items-center text-slate-600 mb-3">
            <MapPin className="h-4 w-4 mr-1" aria-hidden="true" />
            <span className="text-sm">
              {property.city}, {property.state}
            </span>
          </div>
          <div className="flex items-center space-x-4 text-sm text-slate-600">
            <div
              className="flex items-center"
              aria-label={`Accommodates ${property.max_guests} guests`}
            >
              <Users className="h-4 w-4 mr-1" aria-hidden="true" />
              <span>{property.max_guests}</span>
            </div>
            <div
              className="flex items-center"
              aria-label={`${property.bedrooms} bedrooms`}
            >
              <Bed className="h-4 w-4 mr-1" aria-hidden="true" />
              <span>{property.bedrooms}</span>
            </div>
            <div
              className="flex items-center"
              aria-label={`${property.bathrooms} bathrooms`}
            >
              <Bath className="h-4 w-4 mr-1" aria-hidden="true" />
              <span>{property.bathrooms}</span>
            </div>
          </div>
        </CardContent>
        {property.amenities && (property.amenities as string[]).length > 0 && (
          <CardFooter className="px-4 pb-4 pt-0">
            <div className="flex flex-wrap gap-1">
              {(property.amenities as string[])
                .slice(0, 3)
                .map((amenity, index) => (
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
