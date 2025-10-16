import type { APIClientConfig } from "./types";
import { WebPropertyService } from "./services/web-property-service";
import { MobilePropertyService } from "./services/mobile-property-service";

export type Platform = "web" | "mobile";

export interface APIServices {
  property: any; // Will be PropertyAPI instance
  // Add other services as they're implemented
}

export class APIFactory {
  private static instance: APIFactory;
  private platform: Platform;
  private config: APIClientConfig;

  private constructor(platform: Platform, config: APIClientConfig) {
    this.platform = platform;
    this.config = config;
  }

  static initialize(platform: Platform, config: APIClientConfig): APIFactory {
    if (!APIFactory.instance) {
      APIFactory.instance = new APIFactory(platform, config);
    }
    return APIFactory.instance;
  }

  static getInstance(): APIFactory {
    if (!APIFactory.instance) {
      throw new Error("APIFactory must be initialized before use");
    }
    return APIFactory.instance;
  }

  createServices(): APIServices {
    switch (this.platform) {
      case "web":
        return {
          property: new WebPropertyService(this.config),
        };

      case "mobile":
        return {
          property: new MobilePropertyService(this.config),
        };

      default:
        throw new Error(`Unsupported platform: ${this.platform}`);
    }
  }

  updateConfig(config: Partial<APIClientConfig>): void {
    this.config = { ...this.config, ...config };
  }

  getPlatform(): Platform {
    return this.platform;
  }
}

// Convenience function for initializing API services
export function createAPIServices(
  platform: Platform,
  config: APIClientConfig
): APIServices {
  const factory = APIFactory.initialize(platform, config);
  return factory.createServices();
}
