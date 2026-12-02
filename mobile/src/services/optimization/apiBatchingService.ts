import { batteryOptimizer } from "./BatteryOptimizer";
import { NetworkService } from "../networkService";
import { logger } from "../logging/Logger";

export interface BatchableRequest {
  id: string;
  endpoint: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  data?: any;
  headers?: Record<string, string>;
  priority: "high" | "medium" | "low";
  maxAge?: number; // milliseconds
  resolve: (result: any) => void;
  reject: (error: any) => void;
  timestamp: number;
}

export interface BatchConfig {
  maxBatchSize: number;
  batchTimeout: number; // milliseconds
  enableBatching: boolean;
  priorityThresholds: {
    high: number;
    medium: number;
    low: number;
  };
}

class ApiBatchingService {
  private static instance: ApiBatchingService;
  private pendingRequests: Map<string, BatchableRequest[]> = new Map();
  private batchTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();
  private requestCache: Map<string, { data: any; timestamp: number }> =
    new Map();
  private config: BatchConfig;

  private constructor() {
    this.config = {
      maxBatchSize: 10,
      batchTimeout: 1000, // 1 second
      enableBatching: true,
      priorityThresholds: {
        high: 100, // 100ms
        medium: 500, // 500ms
        low: 2000, // 2 seconds
      },
    };

    this.initialize();
  }

  public static getInstance(): ApiBatchingService {
    if (!ApiBatchingService.instance) {
      ApiBatchingService.instance = new ApiBatchingService();
    }
    return ApiBatchingService.instance;
  }

  private initialize(): void {
    // Monitor battery optimization state to adjust batching behavior
    batteryOptimizer.addListener((state) => {
      this.adjustBatchingForOptimization(state.optimizationLevel);
    });

    logger.info("API batching service initialized");
  }

  private adjustBatchingForOptimization(
    level: "normal" | "conservative" | "aggressive"
  ): void {
    switch (level) {
      case "aggressive":
        this.config.batchTimeout = 5000; // 5 seconds
        this.config.maxBatchSize = 20;
        break;
      case "conservative":
        this.config.batchTimeout = 2000; // 2 seconds
        this.config.maxBatchSize = 15;
        break;
      default:
        this.config.batchTimeout = 1000; // 1 second
        this.config.maxBatchSize = 10;
        break;
    }
  }

  public async makeRequest<T>(
    endpoint: string,
    options: {
      method?: "GET" | "POST" | "PUT" | "DELETE";
      data?: any;
      headers?: Record<string, string>;
      priority?: "high" | "medium" | "low";
      maxAge?: number;
      bypassBatching?: boolean;
    } = {}
  ): Promise<T> {
    const {
      method = "GET",
      data,
      headers,
      priority = "medium",
      maxAge = 5 * 60 * 1000, // 5 minutes default
      bypassBatching = false,
    } = options;

    // Check cache first for GET requests
    if (method === "GET") {
      const cached = this.getCachedResponse<T>(endpoint, maxAge);
      if (cached) {
        return cached;
      }
    }

    // Bypass batching for high priority requests or when explicitly requested
    if (bypassBatching || priority === "high" || !this.config.enableBatching) {
      return this.executeImmediateRequest<T>(endpoint, method, data, headers);
    }

    // Add to batch queue
    return new Promise<T>((resolve, reject) => {
      const request: BatchableRequest = {
        id: this.generateRequestId(),
        endpoint,
        method,
        data,
        headers,
        priority,
        maxAge,
        resolve,
        reject,
        timestamp: Date.now(),
      };

      this.addToBatch(request);
    });
  }

  private getCachedResponse<T>(endpoint: string, maxAge: number): T | null {
    const cached = this.requestCache.get(endpoint);
    if (cached && Date.now() - cached.timestamp < maxAge) {
      logger.debug(`Cache hit for endpoint: ${endpoint}`);
      return cached.data as T;
    }
    return null;
  }

  private async executeImmediateRequest<T>(
    endpoint: string,
    method: string,
    data?: any,
    headers?: Record<string, string>
  ): Promise<T> {
    try {
      // This would integrate with your actual API client
      const response = await this.performHttpRequest<T>(
        endpoint,
        method,
        data,
        headers
      );

      // Cache GET responses
      if (method === "GET") {
        this.requestCache.set(endpoint, {
          data: response,
          timestamp: Date.now(),
        });
      }

      return response;
    } catch (error) {
      logger.error(`Immediate request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  private addToBatch(request: BatchableRequest): void {
    const batchKey = this.getBatchKey(request);

    if (!this.pendingRequests.has(batchKey)) {
      this.pendingRequests.set(batchKey, []);
    }

    const batch = this.pendingRequests.get(batchKey)!;
    batch.push(request);

    // Check if batch should be executed immediately
    if (this.shouldExecuteBatchNow(batch)) {
      this.executeBatch(batchKey);
    } else {
      this.scheduleBatchExecution(batchKey, request.priority);
    }
  }

  private getBatchKey(request: BatchableRequest): string {
    // Group requests by method and base endpoint
    const baseEndpoint = request.endpoint.split("?")[0];
    return `${request.method}:${baseEndpoint}`;
  }

  private shouldExecuteBatchNow(batch: BatchableRequest[]): boolean {
    // Execute if batch is full
    if (batch.length >= this.config.maxBatchSize) {
      return true;
    }

    // Execute if there are high priority requests
    const hasHighPriority = batch.some((req) => req.priority === "high");
    if (hasHighPriority) {
      return true;
    }

    // Execute if network conditions are poor and we want to minimize requests
    const networkService = NetworkService.getInstance();
    if (!networkService.isWifiConnection() && batch.length >= 5) {
      return true;
    }

    return false;
  }

  private scheduleBatchExecution(
    batchKey: string,
    priority: "high" | "medium" | "low"
  ): void {
    // Clear existing timer
    const existingTimer = this.batchTimers.get(batchKey);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    // Set new timer based on priority and optimization level
    const timeout = this.getBatchTimeout(priority);
    const timer = setTimeout(() => {
      this.executeBatch(batchKey);
    }, timeout);

    this.batchTimers.set(batchKey, timer);
  }

  private getBatchTimeout(priority: "high" | "medium" | "low"): number {
    const baseTimeout = this.config.priorityThresholds[priority];
    const optimizationState = batteryOptimizer.getOptimizationState();

    // Adjust timeout based on optimization level
    let multiplier = 1;
    if (optimizationState.optimizationLevel === "conservative") {
      multiplier = 1.5;
    } else if (optimizationState.optimizationLevel === "aggressive") {
      multiplier = 2;
    }

    return Math.min(baseTimeout * multiplier, this.config.batchTimeout);
  }

  private async executeBatch(batchKey: string): Promise<void> {
    const batch = this.pendingRequests.get(batchKey);
    if (!batch || batch.length === 0) return;

    // Clear the batch and timer
    this.pendingRequests.delete(batchKey);
    const timer = this.batchTimers.get(batchKey);
    if (timer) {
      clearTimeout(timer);
      this.batchTimers.delete(batchKey);
    }

    logger.debug(
      `Executing batch with ${batch.length} requests for ${batchKey}`
    );

    // Group requests by exact endpoint and method for actual batching
    const groupedRequests = this.groupRequestsForBatching(batch);

    // Execute each group
    for (const [groupKey, requests] of groupedRequests) {
      await this.executeBatchGroup(groupKey, requests);
    }
  }

  private groupRequestsForBatching(
    batch: BatchableRequest[]
  ): Map<string, BatchableRequest[]> {
    const groups = new Map<string, BatchableRequest[]>();

    for (const request of batch) {
      const groupKey = `${request.method}:${request.endpoint}`;

      if (!groups.has(groupKey)) {
        groups.set(groupKey, []);
      }

      groups.get(groupKey)!.push(request);
    }

    return groups;
  }

  private async executeBatchGroup(
    groupKey: string,
    requests: BatchableRequest[]
  ): Promise<void> {
    const [method, endpoint] = groupKey.split(":", 2);

    try {
      if (method === "GET" && requests.length > 1) {
        // For GET requests, we can potentially combine them into a single request
        await this.executeBatchedGETRequests(endpoint, requests);
      } else {
        // For other methods or single requests, execute individually but in parallel
        await this.executeParallelRequests(requests);
      }
    } catch (error) {
      logger.error(`Batch execution failed for ${groupKey}:`, error);

      // Reject all requests in the batch
      requests.forEach((request) => {
        request.reject(error);
      });
    }
  }

  private async executeBatchedGETRequests(
    endpoint: string,
    requests: BatchableRequest[]
  ): Promise<void> {
    // Check if we can batch these GET requests
    const canBatch = this.canBatchGETRequests(requests);

    if (canBatch && requests.length > 1) {
      // Create a batched request
      const batchedEndpoint = this.createBatchedEndpoint(endpoint, requests);

      try {
        const response = await this.performHttpRequest(batchedEndpoint, "GET");

        // Distribute response to individual requests
        this.distributeBatchedResponse(response, requests);

        // Cache the response
        this.requestCache.set(batchedEndpoint, {
          data: response,
          timestamp: Date.now(),
        });
      } catch (_error) {
        // Fall back to individual requests
        await this.executeParallelRequests(requests);
      }
    } else {
      // Execute requests in parallel
      await this.executeParallelRequests(requests);
    }
  }

  private canBatchGETRequests(requests: BatchableRequest[]): boolean {
    // Check if all requests are to the same base endpoint with different query parameters
    const baseEndpoints = new Set(
      requests.map((req) => req.endpoint.split("?")[0])
    );
    return baseEndpoints.size === 1;
  }

  private createBatchedEndpoint(
    baseEndpoint: string,
    requests: BatchableRequest[]
  ): string {
    // This is a simplified example - in practice, you'd need to implement
    // endpoint-specific batching logic based on your API design
    const ids = requests
      .map((req) => {
        const url = new URL(req.endpoint, "http://example.com");
        return url.searchParams.get("id");
      })
      .filter(Boolean);

    if (ids.length > 0) {
      return `${baseEndpoint}?ids=${ids.join(",")}`;
    }

    return baseEndpoint;
  }

  private distributeBatchedResponse(
    response: any,
    requests: BatchableRequest[]
  ): void {
    // This is a simplified example - you'd need to implement response distribution
    // logic based on your API response format
    if (Array.isArray(response)) {
      requests.forEach((request, index) => {
        if (response[index]) {
          request.resolve(response[index]);
        } else {
          request.reject(new Error("No data in batched response"));
        }
      });
    } else {
      // If response can't be distributed, resolve all with the same response
      requests.forEach((request) => {
        request.resolve(response);
      });
    }
  }

  private async executeParallelRequests(
    requests: BatchableRequest[]
  ): Promise<void> {
    const promises = requests.map(async (request) => {
      try {
        const response = await this.performHttpRequest(
          request.endpoint,
          request.method,
          request.data,
          request.headers
        );

        // Cache GET responses
        if (request.method === "GET") {
          this.requestCache.set(request.endpoint, {
            data: response,
            timestamp: Date.now(),
          });
        }

        request.resolve(response);
      } catch (error) {
        request.reject(error);
      }
    });

    await Promise.allSettled(promises);
  }

  private async performHttpRequest<T>(
    endpoint: string,
    method: string,
    data?: any,
    headers?: Record<string, string>
  ): Promise<T> {
    // This is a placeholder - integrate with your actual HTTP client
    // For example, using fetch or axios
    const response = await fetch(endpoint, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
      body: data ? JSON.stringify(data) : undefined,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return response.json();
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Public configuration methods
  public updateConfig(newConfig: Partial<BatchConfig>): void {
    this.config = { ...this.config, ...newConfig };
    logger.info("API batching configuration updated", this.config);
  }

  public getConfig(): BatchConfig {
    return { ...this.config };
  }

  public clearCache(): void {
    this.requestCache.clear();
    logger.info("API request cache cleared");
  }

  public getCacheStats(): {
    size: number;
    oldestEntry: number;
    newestEntry: number;
  } {
    const entries = Array.from(this.requestCache.values());
    const timestamps = entries.map((entry) => entry.timestamp);

    return {
      size: this.requestCache.size,
      oldestEntry: timestamps.length > 0 ? Math.min(...timestamps) : 0,
      newestEntry: timestamps.length > 0 ? Math.max(...timestamps) : 0,
    };
  }

  public cleanup(): void {
    // Clear all pending batches
    this.batchTimers.forEach((timer) => clearTimeout(timer));
    this.batchTimers.clear();

    // Reject all pending requests
    this.pendingRequests.forEach((batch) => {
      batch.forEach((request) => {
        request.reject(new Error("Service shutting down"));
      });
    });
    this.pendingRequests.clear();

    // Clear cache
    this.requestCache.clear();

    logger.info("API batching service cleaned up");
  }
}

export const apiBatchingService = ApiBatchingService.getInstance();
