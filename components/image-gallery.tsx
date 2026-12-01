// eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ChevronLeft, ChevronRight, X, ZoomIn, Grid3X3 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ImageGalleryProps {
  images: string[];
  title: string;
  className?: string;
}

export function ImageGallery({ images, title, className }: ImageGalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showLightbox, setShowLightbox] = useState(false);
  const [showAllPhotos, setShowAllPhotos] = useState(false);

  if (!images || images.length === 0) {
    return (
      <div
        className={cn(
          "relative h-96 bg-slate-200 rounded-lg flex items-center justify-center",
          className
        )}
      >
        <p className="text-slate-500">No images available</p>
      </div>
    );
  }

  const nextImage = () => {
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const goToImage = (index: number) => {
    setCurrentIndex(index);
  };

  return (
    <>
      <div className={cn("relative", className)}>
        {/* Main Gallery Layout */}
        <div className="grid grid-cols-4 gap-2 h-96">
          {/* Main Image */}
          <div className="col-span-2 relative rounded-l-lg overflow-hidden cursor-pointer group">
            <Image
              src={images[0]}
              alt={`${title} - Main photo`}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              onClick={() => {
                setCurrentIndex(0);
                setShowLightbox(true);
              }}
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
            <Button
              variant="secondary"
              size="sm"
              className="absolute bottom-4 left-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              onClick={(e) => {
                e.stopPropagation();
                setCurrentIndex(0);
                setShowLightbox(true);
              }}
            >
              <ZoomIn className="h-4 w-4 mr-2" />
              View
            </Button>
          </div>

          {/* Side Images */}
          <div className="col-span-2 grid grid-rows-2 gap-2">
            {images.slice(1, 3).map((image, index) => (
              <div
                key={index + 1}
                className="relative overflow-hidden cursor-pointer group rounded-r-lg"
              >
                <Image
                  src={image}
                  alt={`${title} - Photo ${index + 2}`}
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  onClick={() => {
                    setCurrentIndex(index + 1);
                    setShowLightbox(true);
                  }}
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
              </div>
            ))}

            {/* Show All Photos Button */}
            {images.length > 3 && (
              <div className="relative overflow-hidden rounded-r-lg">
                <Image
                  src={images[3] || images[2]}
                  alt={`${title} - More photos`}
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <Button
                    variant="secondary"
                    onClick={() => setShowAllPhotos(true)}
                    className="gap-2"
                  >
                    <Grid3X3 className="h-4 w-4" />
                    Show all {images.length} photos
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      <Dialog open={showLightbox} onOpenChange={setShowLightbox}>
        <DialogContent className="max-w-6xl w-full h-[90vh] p-0">
          <div className="relative w-full h-full bg-black rounded-lg overflow-hidden">
            {/* Close Button */}
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4 z-10 bg-black/50 hover:bg-black/70 text-white"
              onClick={() => setShowLightbox(false)}
            >
              <X className="h-6 w-6" />
            </Button>

            {/* Navigation Buttons */}
            {images.length > 1 && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white"
                  onClick={prevImage}
                >
                  <ChevronLeft className="h-6 w-6" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-4 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white"
                  onClick={nextImage}
                >
                  <ChevronRight className="h-6 w-6" />
                </Button>
              </>
            )}

            {/* Main Image */}
            <div className="relative w-full h-full">
              <Image
                src={images[currentIndex]}
                alt={`${title} - Photo ${currentIndex + 1}`}
                fill
                className="object-contain"
              />
            </div>

            {/* Image Counter */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
              {currentIndex + 1} / {images.length}
            </div>

            {/* Thumbnail Strip */}
            {images.length > 1 && (
              <div className="absolute bottom-4 left-4 right-4">
                <div className="flex gap-2 justify-center overflow-x-auto pb-2">
                  {images.map((image, index) => (
                    <button
                      key={index}
                      onClick={() => goToImage(index)}
                      className={cn(
                        "relative w-16 h-12 rounded overflow-hidden flex-shrink-0 border-2 transition-all duration-200",
                        currentIndex === index
                          ? "border-white scale-110"
                          : "border-transparent opacity-70 hover:opacity-100"
                      )}
                    >
                      <Image
                        src={image}
                        alt={`Thumbnail ${index + 1}`}
                        fill
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* All Photos Grid Modal */}
      <Dialog open={showAllPhotos} onOpenChange={setShowAllPhotos}>
        <DialogContent className="max-w-6xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">
                All Photos ({images.length})
              </h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowAllPhotos(false)}
              >
                <X className="h-6 w-6" />
              </Button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {images.map((image, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`View photo ${index + 1} of ${title}`}
                  className="relative aspect-square rounded-lg overflow-hidden cursor-pointer group w-full"
                  onClick={() => {
                    setCurrentIndex(index);
                    setShowAllPhotos(false);
                    setShowLightbox(true);
                  }}
                >
                  <Image
                    src={image}
                    alt={`${title} - Photo ${index + 1}`}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300" />
                  <div className="absolute bottom-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
                    {index + 1}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
