"use client";

import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOptimisticFavorites } from "@/hooks/use-optimistic-favorites";
import { useAnnounce } from "@/hooks/use-announce";
import { cn } from "@/lib/utils";

interface OptimisticFavoritesButtonProps {
  propertyId: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "default" | "ghost" | "outline";
  showText?: boolean;
}

export function OptimisticFavoritesButton({
  propertyId,
  className,
  size = "md",
  variant = "ghost",
  showText = false,
}: OptimisticFavoritesButtonProps) {
  const { isFavorite, toggleFavorite, isMutating } = useOptimisticFavorites();
  const announceMessage = useAnnounce();

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    await toggleFavorite(propertyId);
    announceMessage(favorite ? "Removed from favorites" : "Added to favorites");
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
        isMutating && "opacity-75",
        className
      )}
      onClick={handleToggle}
      disabled={isMutating}
      aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
    >
      <Heart
        className={cn(
          iconSizes[size],
          "transition-all duration-200",
          favorite
            ? "fill-red-500 text-red-500"
            : "text-slate-600 hover:text-red-500",
          isMutating && "animate-pulse"
        )}
      />
      {showText && <span className="ml-2">{favorite ? "Saved" : "Save"}</span>}
    </Button>
  );
}
