import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Property } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, MapPin, Users, Bed, Bath } from "lucide-react";

interface PropertyCardGridProps {
  property: Property;
  priority?: boolean;
  index?: number;
}

export function PropertyCardGrid({
  property,
  priority = false,
  index = 0,
}: PropertyCardGridProps) {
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
      <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer group h-full focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-offset-2">
        <div className="relative h-48 w-full overflow-hidden">
          <Image
            src={imageSrc}
            alt={`${property.title} - Property image showing accommodation in ${property.city}, ${property.state}`}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            priority={shouldPrioritize}
            loading={shouldPrioritize ? "eager" : "lazy"}
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            quality={shouldPrioritize ? 85 : 75}
            onError={handleImageError}
            placeholder="blur"
            blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
          />
          {property.average_rating && (
            <div
              className="absolute top-3 right-3 bg-white px-2 py-1 rounded-full flex items-center space-x-1 shadow-md"
              aria-label={`Rating: ${property.average_rating.toFixed(1)} out of 5 stars`}
            >
              <Star
                className="h-3 w-3 fill-yellow-400 text-yellow-400"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold">
                {property.average_rating.toFixed(1)}
              </span>
            </div>
          )}
          {property.amenities &&
            (property.amenities as string[]).includes("WiFi") && (
              <div className="absolute top-3 left-3">
                <Badge
                  variant="secondary"
                  className="text-xs bg-white/90 text-slate-700"
                >
                  WiFi
                </Badge>
              </div>
            )}
        </div>

        <CardContent className="p-4 flex-1 flex flex-col">
          <div className="flex items-start justify-between mb-2">
            <h3 className="font-semibold text-base line-clamp-1 flex-1 mr-2">
              {property.title}
            </h3>
            <div className="text-right">
              <p className="text-base font-bold whitespace-nowrap">
                ${property.price_per_night}
              </p>
              <p className="text-xs text-slate-500">/night</p>
            </div>
          </div>

          <div className="flex items-center text-slate-600 mb-3">
            <MapPin className="h-3 w-3 mr-1 flex-shrink-0" aria-hidden="true" />
            <span className="text-xs line-clamp-1">
              {property.city}, {property.state}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600 mt-auto">
            <div className="flex items-center space-x-3">
              <div
                className="flex items-center"
                aria-label={`Accommodates ${property.max_guests} guests`}
              >
                <Users className="h-3 w-3 mr-1" aria-hidden="true" />
                <span>{property.max_guests}</span>
              </div>
              <div
                className="flex items-center"
                aria-label={`${property.bedrooms} bedrooms`}
              >
                <Bed className="h-3 w-3 mr-1" aria-hidden="true" />
                <span>{property.bedrooms}</span>
              </div>
              <div
                className="flex items-center"
                aria-label={`${property.bathrooms} bathrooms`}
              >
                <Bath className="h-3 w-3 mr-1" aria-hidden="true" />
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
