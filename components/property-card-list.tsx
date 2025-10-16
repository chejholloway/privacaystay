import Link from "next/link";
import Image from "next/image";
import { Property } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, MapPin, Users, Bed, Bath, Wifi, Car } from "lucide-react";

interface PropertyCardListProps {
  property: Property;
  priority?: boolean;
}

export function PropertyCardList({
  property,
  priority = false,
}: PropertyCardListProps) {
  const images = property.images as string[];
  const mainImage =
    images && images.length > 0
      ? images[0]
      : "https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?auto=compress&cs=tinysrgb&w=800";
  const amenities = property.amenities as string[];

  return (
    <Link href={`/properties/${property.id}`}>
      <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer group">
        <CardContent className="p-0">
          <div className="flex flex-col md:flex-row">
            {/* Image Section */}
            <div className="relative w-full md:w-80 h-64 md:h-48 flex-shrink-0 overflow-hidden">
              <Image
                src={mainImage}
                alt={property.title}
                fill
                sizes="(max-width: 768px) 100vw, 320px"
                priority={priority}
                className="object-cover group-hover:scale-105 transition-transform duration-300"
              />
              {property.average_rating && (
                <div className="absolute top-3 right-3 bg-white px-2 py-1 rounded-full flex items-center space-x-1 shadow-md">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <span className="text-sm font-semibold">
                    {property.average_rating.toFixed(1)}
                  </span>
                </div>
              )}
            </div>

            {/* Content Section */}
            <div className="flex-1 p-6 flex flex-col justify-between">
              <div>
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 mr-4">
                    <h3 className="font-semibold text-xl mb-1 line-clamp-1">
                      {property.title}
                    </h3>
                    <div className="flex items-center text-slate-600 mb-2">
                      <MapPin className="h-4 w-4 mr-1" />
                      <span className="text-sm">
                        {property.city}, {property.state}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold">
                      ${property.price_per_night}
                    </p>
                    <p className="text-sm text-slate-500">/night</p>
                  </div>
                </div>

                {/* Description */}
                <p className="text-slate-600 text-sm mb-4 line-clamp-2 leading-relaxed">
                  {property.description}
                </p>

                {/* Property Details */}
                <div className="flex items-center space-x-6 text-sm text-slate-600 mb-4">
                  <div className="flex items-center">
                    <Users className="h-4 w-4 mr-1" />
                    <span>{property.max_guests} guests</span>
                  </div>
                  <div className="flex items-center">
                    <Bed className="h-4 w-4 mr-1" />
                    <span>{property.bedrooms} bedrooms</span>
                  </div>
                  <div className="flex items-center">
                    <Bath className="h-4 w-4 mr-1" />
                    <span>{property.bathrooms} bathrooms</span>
                  </div>
                  {property.review_count && property.review_count > 0 && (
                    <div className="flex items-center">
                      <Star className="h-4 w-4 mr-1" />
                      <span>{property.review_count} reviews</span>
                    </div>
                  )}
                </div>

                {/* Amenities */}
                {amenities && amenities.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {amenities.slice(0, 6).map((amenity, index) => {
                      let icon = null;
                      if (amenity.toLowerCase().includes("wifi")) {
                        icon = <Wifi className="h-3 w-3 mr-1" />;
                      } else if (amenity.toLowerCase().includes("parking")) {
                        icon = <Car className="h-3 w-3 mr-1" />;
                      }

                      return (
                        <Badge
                          key={index}
                          variant="secondary"
                          className="text-xs flex items-center"
                        >
                          {icon}
                          {amenity}
                        </Badge>
                      );
                    })}
                    {amenities.length > 6 && (
                      <Badge variant="outline" className="text-xs">
                        +{amenities.length - 6} more
                      </Badge>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
