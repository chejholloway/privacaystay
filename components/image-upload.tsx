"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { X, Upload, Image as ImageIcon, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ImageUploadProps {
  images: string[];
  onImagesChange: (images: string[]) => void;
  maxImages?: number;
  className?: string;
}

interface UploadingImage {
  id: string;
  file: File;
  preview: string;
  progress: number;
  error?: string;
}

export function ImageUpload({
  images,
  onImagesChange,
  maxImages = 10,
  className,
}: ImageUploadProps) {
  const [uploadingImages, setUploadingImages] = useState<UploadingImage[]>([]);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const remainingSlots = maxImages - images.length;
      const filesToProcess = acceptedFiles.slice(0, remainingSlots);

      const newUploadingImages: UploadingImage[] = filesToProcess.map(
        (file) => ({
          id: Math.random().toString(36).substr(2, 9),
          file,
          preview: URL.createObjectURL(file),
          progress: 0,
        })
      );

      setUploadingImages((prev) => [...prev, ...newUploadingImages]);

      // Simulate upload process (replace with actual upload logic)
      for (const uploadingImage of newUploadingImages) {
        try {
          await simulateUpload(uploadingImage.id);

          // Add to images array when upload completes
          onImagesChange([...images, uploadingImage.preview]);

          // Remove from uploading
          setUploadingImages((prev) =>
            prev.filter((img) => img.id !== uploadingImage.id)
          );
        } catch (_error) {
          // Handle upload error
          setUploadingImages((prev) =>
            prev.map((img) =>
              img.id === uploadingImage.id
                ? { ...img, error: "Upload failed" }
                : img
            )
          );
        }
      }
    },
    [images, maxImages, onImagesChange]
  );

  const simulateUpload = async (imageId: string) => {
    return new Promise<void>((resolve, _reject) => {
      let progress = 0;
      const interval = setInterval(() => {
        progress += Math.random() * 30;
        if (progress >= 100) {
          progress = 100;
          clearInterval(interval);
          resolve();
        }

        setUploadingImages((prev) =>
          prev.map((img) => (img.id === imageId ? { ...img, progress } : img))
        );
      }, 200);
    });
  };
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".webp"],
    },
    maxFiles: maxImages - images.length,
    disabled: images.length >= maxImages,
  });

  const removeImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    onImagesChange(newImages);
  };

  const removeUploadingImage = (id: string) => {
    setUploadingImages((prev) => {
      const imageToRemove = prev.find((img) => img.id === id);
      if (imageToRemove) {
        URL.revokeObjectURL(imageToRemove.preview);
      }
      return prev.filter((img) => img.id !== id);
    });
  };

  const moveImage = (fromIndex: number, toIndex: number) => {
    const newImages = [...images];
    const [movedImage] = newImages.splice(fromIndex, 1);
    newImages.splice(toIndex, 0, movedImage);
    onImagesChange(newImages);
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== index) {
      moveImage(draggedIndex, index);
      setDraggedIndex(index);
    }
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Upload Area */}
      {images.length < maxImages && (
        <Card
          {...getRootProps()}
          className={cn(
            "border-2 border-dashed p-8 text-center cursor-pointer transition-colors",
            isDragActive
              ? "border-blue-500 bg-blue-50"
              : "border-slate-300 hover:border-slate-400"
          )}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 bg-slate-100 rounded-full">
              <Upload className="h-8 w-8 text-slate-600" />
            </div>
            <div>
              <p className="text-lg font-medium">
                {isDragActive ? "Drop images here" : "Upload property photos"}
              </p>
              <p className="text-sm text-slate-500 mt-1">
                Drag and drop images, or click to browse
              </p>
              <p className="text-xs text-slate-400 mt-2">
                {images.length} / {maxImages} images uploaded
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Image Grid */}
      {(images.length > 0 || uploadingImages.length > 0) && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {/* Existing Images */}
          {images.map((image, index) => (
            <div
              key={index}
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragEnd={handleDragEnd}
              className={cn(
                "relative aspect-square rounded-lg overflow-hidden group cursor-move",
                draggedIndex === index && "opacity-50"
              )}
            >
              <Image
                src={image}
                alt={`Property image ${index + 1}`}
                fill
                className="object-cover"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
              <Button
                variant="destructive"
                size="icon"
                className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => removeImage(index)}
              >
                <X className="h-3 w-3" />
              </Button>
              {index === 0 && (
                <div className="absolute bottom-2 left-2 bg-blue-600 text-white text-xs px-2 py-1 rounded">
                  Main Photo
                </div>
              )}
            </div>
          ))}

          {/* Uploading Images */}
          {uploadingImages.map((uploadingImage) => (
            <div
              key={uploadingImage.id}
              className="relative aspect-square rounded-lg overflow-hidden"
            >
              <Image
                src={uploadingImage.preview}
                alt="Uploading..."
                fill
                className="object-cover"
              />
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                {uploadingImage.error ? (
                  <div className="text-center text-white">
                    <AlertCircle className="h-6 w-6 mx-auto mb-2" />
                    <p className="text-xs">Upload failed</p>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-white hover:text-white mt-1"
                      onClick={() => removeUploadingImage(uploadingImage.id)}
                    >
                      Remove
                    </Button>
                  </div>
                ) : (
                  <div className="text-center text-white w-full px-4">
                    <Progress
                      value={uploadingImage.progress}
                      className="mb-2"
                    />
                    <p className="text-xs">
                      {Math.round(uploadingImage.progress)}%
                    </p>
                  </div>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2 h-6 w-6 text-white hover:text-white"
                onClick={() => removeUploadingImage(uploadingImage.id)}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Instructions */}
      {images.length === 0 && uploadingImages.length === 0 && (
        <div className="text-center py-8 text-slate-500">
          <ImageIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No images uploaded yet</p>
          <p className="text-sm mt-1">Add photos to showcase your property</p>
        </div>
      )}
    </div>
  );
}
