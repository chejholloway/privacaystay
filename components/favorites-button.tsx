"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFavorites } from "@/hooks/use-favorites";
import { useAnnounce } from "@/hooks/use-announce";
import { cn } from "@/lib/utils";

interface FavoritesButtonProps {
  propertyId: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "default" | "ghost" | "outline";
  showText?: boolean;
}

export function FavoritesButton({
  propertyId,
  className,
  size = "md",
  variant = "ghost",
  showText = false,
}: FavoritesButtonProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const announceMessage = useAnnounce();
  const [isLoading, setIsLoading] = useState(false);

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setIsLoading(true);
    await toggleFavorite(propertyId);
    announceMessage(favorite ? "Removed from favorites" : "Added to favorites");
    setIsLoading(false);
  };

  const favorite = isFavorite(propertyId);

  const sizeClasses = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-12 w-12",
  };

  const iconSizes = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };

  return (
    <Button
      variant={variant}
      size={showText ? "sm" : "icon"}
      className={cn(
        !showText && sizeClasses[size],
        "transition-all duration-200 hover:scale-105",
        favorite && variant === "ghost" && "hover:bg-red-50",
        className
      )}
      onClick={handleToggle}
      disabled={isLoading}
      aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
    >
      <Heart
        className={cn(
          iconSizes[size],
          "transition-all duration-200",
          favorite
            ? "fill-red-500 text-red-500"
            : "text-slate-600 hover:text-red-500",
          isLoading && "animate-pulse"
        )}
      />
      {showText && <span className="ml-2">{favorite ? "Saved" : "Save"}</span>}
    </Button>
  );
}
