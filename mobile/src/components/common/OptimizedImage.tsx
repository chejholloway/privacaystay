import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Image,
  ImageStyle,
  ViewStyle,
  StyleSheet,
  Animated,
  ActivityIndicator,
  Text,
} from "react-native";
import FastImage, { FastImageProps, ResizeMode } from "react-native-fast-image";
import { performanceMonitor } from "../../services/performance/PerformanceMonitor";
import { logger } from "../../services/logging/Logger";

export interface OptimizedImageProps
  extends Omit<FastImageProps, "source" | "style" | "onError" | "fallback"> {
  source: string | { uri: string } | number;
  placeholder?: string | number;
  fallback?: string | number;
  width?: number;
  height?: number;
  resizeMode?: ResizeMode;
  style?: ImageStyle;
  containerStyle?: ViewStyle;
  showLoadingIndicator?: boolean;
  showErrorMessage?: boolean;
  onLoadStart?: () => void;
  onLoadEnd?: () => void;
  onError?: (error: any) => void;
  priority?: "low" | "normal" | "high";
  cache?: "immutable" | "web" | "cacheOnly";
  preload?: boolean;
  progressive?: boolean;
  quality?: number; // 0-100
  blurRadius?: number;
  tintColor?: string;
}

export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  source,
  placeholder,
  fallback,
  width,
  height,
  resizeMode = "cover",
  style,
  containerStyle,
  showLoadingIndicator = true,
  showErrorMessage = true,
  onLoadStart,
  onLoadEnd,
  onError,
  priority = "normal",
  cache = "immutable",
  preload = false,
  progressive = true,
  quality = 85,
  blurRadius,
  tintColor,
  ...props
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [loadStartTime, setLoadStartTime] = useState<number>(0);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const placeholderFadeAnim = useRef(new Animated.Value(1)).current;

  const imageUri =
    typeof source === "string"
      ? source
      : typeof source === "object" && "uri" in source
        ? source.uri
        : null;

  useEffect(() => {
    if (preload && imageUri) {
      FastImage.preload([{ uri: imageUri, priority }]);
    }
  }, [imageUri, preload, priority]);

  const handleLoadStart = () => {
    setLoadStartTime(Date.now());
    setIsLoading(true);
    setHasError(false);
    onLoadStart?.();
  };

  const handleLoadEnd = () => {
    const loadTime = Date.now() - loadStartTime;

    // Record image load performance
    performanceMonitor.recordMetric("image_load_time", loadTime, {
      uri: imageUri,
      width,
      height,
      resizeMode,
      cache,
      priority,
    });

    setIsLoading(false);

    // Fade in animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(placeholderFadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    onLoadEnd?.();
    logger.debug(`Image loaded in ${loadTime}ms: ${imageUri}`);
  };

  const handleError = (error?: any) => {
    const loadTime = Date.now() - loadStartTime;

    performanceMonitor.recordMetric("image_load_error", loadTime, {
      uri: imageUri,
      error: error?.nativeEvent?.error || "Unknown error",
    });

    setIsLoading(false);
    setHasError(true);
    onError?.(error);
    logger.warn(`Image load failed: ${imageUri}`, error);
  };

  const getImageSource = () => {
    if (hasError && fallback) {
      return typeof fallback === "string" ? { uri: fallback } : fallback;
    }

    if (typeof source === "string") {
      return { uri: source };
    }

    return source;
  };

  const getImageStyle = (): ImageStyle => {
    const baseStyle: ImageStyle = {
      width,
      height,
      ...style,
    };

    if (tintColor) {
      baseStyle.tintColor = tintColor;
    }

    return baseStyle;
  };

  const getFastImageProps = (): FastImageProps => {
    const fastImageSource = getImageSource();

    return {
      source: fastImageSource,
      style: getImageStyle() as unknown as FastImageProps["style"],
      resizeMode,
      onLoadStart: handleLoadStart,
      onLoadEnd: handleLoadEnd,
      onError: handleError,
      ...props,
    };
  };

  const renderPlaceholder = () => {
    if (!placeholder && !showLoadingIndicator) return null;

    return (
      <Animated.View
        style={[
          styles.placeholder,
          {
            opacity: placeholderFadeAnim,
            width,
            height,
          },
          containerStyle,
        ]}
      >
        {placeholder ? (
          <Image
            source={
              typeof placeholder === "string"
                ? { uri: placeholder }
                : placeholder
            }
            style={[getImageStyle(), { opacity: 0.3 }]}
            resizeMode={resizeMode}
            blurRadius={blurRadius || 5}
          />
        ) : (
          <View style={styles.placeholderContent}>
            {showLoadingIndicator && isLoading && (
              <ActivityIndicator size="small" color="#999" />
            )}
          </View>
        )}
      </Animated.View>
    );
  };

  const renderErrorState = () => {
    if (!hasError || !showErrorMessage) return null;

    return (
      <View style={[styles.errorContainer, { width, height }, containerStyle]}>
        <Text style={styles.errorText}>Failed to load image</Text>
      </View>
    );
  };

  const renderImage = () => {
    if (hasError && !fallback) {
      return renderErrorState();
    }

    return (
      <Animated.View style={{ opacity: fadeAnim }}>
        <FastImage {...getFastImageProps()} />
      </Animated.View>
    );
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {renderPlaceholder()}
      {renderImage()}
    </View>
  );
};

// Image preloader utility
export class ImagePreloader {
  private static preloadedImages = new Set<string>();

  public static async preloadImages(
    urls: string[],
    priority: "low" | "normal" | "high" = "normal"
  ): Promise<void> {
    const startTime = Date.now();

    try {
      const imagesToPreload = urls
        .filter((url) => !this.preloadedImages.has(url))
        .map((uri) => ({ uri, priority }));

      if (imagesToPreload.length === 0) {
        return;
      }

      await FastImage.preload(imagesToPreload);

      // Mark images as preloaded
      urls.forEach((url) => this.preloadedImages.add(url));

      const preloadTime = Date.now() - startTime;
      performanceMonitor.recordMetric("image_preload_batch", preloadTime, {
        count: imagesToPreload.length,
        priority,
      });

      logger.debug(
        `Preloaded ${imagesToPreload.length} images in ${preloadTime}ms`
      );
    } catch (error) {
      const preloadTime = Date.now() - startTime;
      performanceMonitor.recordMetric("image_preload_error", preloadTime, {
        count: urls.length,
        error: error instanceof Error ? error.message : String(error),
      });
      logger.error("Image preload failed:", error);
    }
  }

  public static clearPreloadCache(): void {
    FastImage.clearMemoryCache();
    FastImage.clearDiskCache();
    this.preloadedImages.clear();
    logger.info("Image cache cleared");
  }

  public static isPreloaded(url: string): boolean {
    return this.preloadedImages.has(url);
  }
}

// Progressive image component for large images
export const ProgressiveImage: React.FC<
  OptimizedImageProps & {
    lowResSource?: string;
    highResSource: string;
  }
> = ({ lowResSource, highResSource, ...props }) => {
  const [_highResLoaded, setHighResLoaded] = useState(false);
  const highResOpacity = useRef(new Animated.Value(0)).current;

  const handleHighResLoad = () => {
    setHighResLoaded(true);
    Animated.timing(highResOpacity, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={props.containerStyle}>
      {/* Low resolution image */}
      {lowResSource && (
        <OptimizedImage
          {...props}
          source={lowResSource}
          style={{ ...props.style, position: "absolute" }}
          blurRadius={1}
        />
      )}

      {/* High resolution image */}
      <Animated.View style={{ opacity: highResOpacity }}>
        <OptimizedImage
          {...props}
          source={highResSource}
          onLoadEnd={handleHighResLoad}
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "relative",
  },
  placeholder: {
    position: "absolute",
    top: 0,
    left: 0,
    backgroundColor: "#f0f0f0",
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderContent: {
    justifyContent: "center",
    alignItems: "center",
    flex: 1,
  },
  errorContainer: {
    backgroundColor: "#f5f5f5",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ddd",
    borderStyle: "dashed",
  },
  errorText: {
    color: "#999",
    fontSize: 12,
    textAlign: "center",
  },
});
