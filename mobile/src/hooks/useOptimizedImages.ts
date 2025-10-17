import { useEffect, useCallback, useRef, useState } from 'react';
import { imageCacheManager } from '../services/cache/ImageCacheManager';
import { performanceMonitor } from '../services/performance/PerformanceMonitor';
import { logger } from '../services/logging/Logger';

export interface UseOptimizedImagesOptions {
  preloadNext?: number;
  enableIntelligentPreload?: boolean;
  priority?: 'low' | 'normal' | 'high';
}

export const useOptimizedImages = (
  images: string[],
  options: UseOptimizedImagesOptions = {}
) => {
  const {
    preloadNext = 3,
    enableIntelligentPreload = true,
    priority = 'normal',
  } = options;

  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>(
    {}
  );
  const [errorStates, setErrorStates] = useState<Record<string, boolean>>({});
  const scrollDirection = useRef<'up' | 'down' | 'none'>('none');
  const lastScrollY = useRef<number>(0);

  // Preload current and next images
  useEffect(() => {
    if (images.length === 0) return;

    const preloadImages = async () => {
      try {
        // Preload current images
        await imageCacheManager.preloadImages(images, priority);

        // Preload next images if enabled
        if (preloadNext > 0 && images.length > preloadNext) {
          const nextImages = images.slice(0, preloadNext);
          await imageCacheManager.preloadImages(nextImages, 'low');
        }
      } catch (error) {
        logger.error('Failed to preload images:', error);
      }
    };

    preloadImages();
  }, [images, preloadNext, priority]);

  // Track scroll direction for intelligent preloading
  const updateScrollDirection = useCallback((scrollY: number) => {
    const diff = scrollY - lastScrollY.current;
    if (Math.abs(diff) > 10) {
      // Threshold to avoid jitter
      scrollDirection.current = diff > 0 ? 'down' : 'up';
      lastScrollY.current = scrollY;
    }
  }, []);

  // Intelligent preloading based on scroll behavior
  const intelligentPreload = useCallback(
    async (currentIndex: number, visibleImages: string[]) => {
      if (!enableIntelligentPreload) return;

      const nextImages = images.slice(
        currentIndex + 1,
        currentIndex + preloadNext + 1
      );

      await imageCacheManager.intelligentPreload(
        visibleImages,
        nextImages,
        scrollDirection.current
      );
    },
    [images, preloadNext, enableIntelligentPreload]
  );

  // Image loading state management
  const setImageLoading = useCallback((uri: string, loading: boolean) => {
    setLoadingStates(prev => ({ ...prev, [uri]: loading }));
  }, []);

  const setImageError = useCallback((uri: string, error: boolean) => {
    setErrorStates(prev => ({ ...prev, [uri]: error }));
  }, []);

  // Get optimized image props
  const getImageProps = useCallback(
    (uri: string) => {
      const isLoading = loadingStates[uri] || false;
      const hasError = errorStates[uri] || false;
      const isCached = imageCacheManager.isCached(uri);

      return {
        uri,
        isLoading,
        hasError,
        isCached,
        onLoadStart: () => {
          setImageLoading(uri, true);
          imageCacheManager.recordImageAccess(uri);
        },
        onLoadEnd: () => {
          setImageLoading(uri, false);
        },
        onError: () => {
          setImageLoading(uri, false);
          setImageError(uri, true);
        },
      };
    },
    [loadingStates, errorStates, setImageLoading, setImageError]
  );

  // Batch preload utility
  const batchPreload = useCallback(
    async (
      imageUrls: string[],
      batchPriority: 'low' | 'normal' | 'high' = 'normal'
    ) => {
      const startTime = Date.now();

      try {
        await imageCacheManager.preloadImages(imageUrls, batchPriority);

        const preloadTime = Date.now() - startTime;
        performanceMonitor.recordMetric('batch_image_preload', preloadTime, {
          count: imageUrls.length,
          priority: batchPriority,
        });
      } catch (error) {
        logger.error('Batch preload failed:', error);
      }
    },
    []
  );

  // Get cache statistics
  const getCacheStats = useCallback(async () => {
    return await imageCacheManager.getCacheStats();
  }, []);

  // Clear cache
  const clearCache = useCallback(async () => {
    await imageCacheManager.clearCache();
    setLoadingStates({});
    setErrorStates({});
  }, []);

  return {
    getImageProps,
    intelligentPreload,
    updateScrollDirection,
    batchPreload,
    getCacheStats,
    clearCache,
    loadingStates,
    errorStates,
  };
};

// Hook for image gallery optimization
export const useImageGallery = (images: string[]) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 2 });

  const { getImageProps, intelligentPreload, batchPreload } =
    useOptimizedImages(images, {
      preloadNext: 5,
      enableIntelligentPreload: true,
      priority: 'high',
    });

  // Update visible range and trigger intelligent preloading
  const updateVisibleRange = useCallback(
    (index: number, viewportSize: number = 3) => {
      const start = Math.max(0, index - Math.floor(viewportSize / 2));
      const end = Math.min(
        images.length - 1,
        index + Math.floor(viewportSize / 2)
      );

      setCurrentIndex(index);
      setVisibleRange({ start, end });

      // Get visible images
      const visibleImages = images.slice(start, end + 1);

      // Trigger intelligent preloading
      intelligentPreload(index, visibleImages);
    },
    [images, intelligentPreload]
  );

  // Preload images around current index
  useEffect(() => {
    const preloadAroundCurrent = async () => {
      const preloadStart = Math.max(0, currentIndex - 2);
      const preloadEnd = Math.min(images.length - 1, currentIndex + 4);
      const imagesToPreload = images.slice(preloadStart, preloadEnd + 1);

      await batchPreload(imagesToPreload, 'high');
    };

    preloadAroundCurrent();
  }, [currentIndex, images, batchPreload]);

  return {
    currentIndex,
    visibleRange,
    updateVisibleRange,
    getImageProps,
  };
};

// Hook for list/grid image optimization
export const useListImages = (images: string[], itemsPerPage: number = 20) => {
  const [currentPage, setCurrentPage] = useState(0);

  const { getImageProps, batchPreload } = useOptimizedImages(images, {
    preloadNext: itemsPerPage,
    enableIntelligentPreload: true,
    priority: 'normal',
  });

  // Preload next page images
  const preloadNextPage = useCallback(async () => {
    const nextPageStart = (currentPage + 1) * itemsPerPage;
    const nextPageEnd = nextPageStart + itemsPerPage;
    const nextPageImages = images.slice(nextPageStart, nextPageEnd);

    if (nextPageImages.length > 0) {
      await batchPreload(nextPageImages, 'low');
    }
  }, [currentPage, itemsPerPage, images, batchPreload]);

  // Update current page and trigger preloading
  const updatePage = useCallback(
    (page: number) => {
      setCurrentPage(page);

      // Preload next page in background
      setTimeout(preloadNextPage, 100);
    },
    [preloadNextPage]
  );

  return {
    currentPage,
    updatePage,
    getImageProps,
    preloadNextPage,
  };
};
