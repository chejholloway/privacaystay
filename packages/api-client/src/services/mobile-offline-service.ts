import type { APIResponse, NetworkStatus } from "../types";

export interface OfflineAction {
  id: string;
  method: string;
  url: string;
  data?: any;
  headers?: Record<string, string>;
  timestamp: number;
  retryCount: number;
  maxRetries: number;
}

export interface OfflineServiceConfig {
  maxQueueSize: number;
  maxRetries: number;
  retryDelay: number;
  storageKey: string;
}

// Helper function to safely import optional dependencies
async function safeImport<T>(moduleName: string): Promise<T | null> {
  try {
    return await import(moduleName);
  } catch {
    return null;
  }
}

export class MobileOfflineService {
  private queue: OfflineAction[] = [];
  private isProcessing = false;
  private storage: any = null;
  private config: OfflineServiceConfig;

  constructor(config: Partial<OfflineServiceConfig> = {}) {
    this.config = {
      maxQueueSize: 100,
      maxRetries: 3,
      retryDelay: 1000,
      storageKey: "offline_actions_queue",
      ...config,
    };

    this.initializeStorage();
  }

  /**
   * Initialize storage for offline actions
   */
  private async initializeStorage(): Promise<void> {
    try {
      // Try Expo SecureStore first
      const SecureStore = await safeImport("expo-secure-store");
      if (SecureStore) {
        this.storage = {
          getItem: (key: string) => (SecureStore as any).getItemAsync(key),
          setItem: (key: string, value: string) =>
            (SecureStore as any).setItemAsync(key, value),
          removeItem: (key: string) =>
            (SecureStore as any).deleteItemAsync(key),
        };
      } else {
        // Fallback to AsyncStorage
        const AsyncStorage = await safeImport(
          "@react-native-async-storage/async-storage"
        );
        if (AsyncStorage) {
          const storage = (AsyncStorage as any).default || AsyncStorage;
          this.storage = {
            getItem: (key: string) => storage.getItem(key),
            setItem: (key: string, value: string) =>
              storage.setItem(key, value),
            removeItem: (key: string) => storage.removeItem(key),
          };
        }
      }

      // Load existing queue from storage
      await this.loadQueueFromStorage();
    } catch (error) {
      console.warn("Failed to initialize offline storage:", error);
    }
  }

  /**
   * Add action to offline queue
   */
  public async queueAction(
    method: string,
    url: string,
    data?: any,
    headers?: Record<string, string>
  ): Promise<string> {
    const action: OfflineAction = {
      id: this.generateActionId(),
      method,
      url,
      data,
      headers,
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries: this.config.maxRetries,
    };

    // Remove oldest actions if queue is full
    if (this.queue.length >= this.config.maxQueueSize) {
      this.queue.shift();
    }

    this.queue.push(action);
    await this.saveQueueToStorage();

    return action.id;
  }

  /**
   * Process offline queue when network is restored
   */
  public async processQueue(
    executeRequest: (
      method: string,
      url: string,
      data?: any,
      headers?: Record<string, string>
    ) => Promise<APIResponse<any>>
  ): Promise<void> {
    if (this.isProcessing || this.queue.length === 0) {
      return;
    }

    this.isProcessing = true;

    try {
      const actionsToProcess = [...this.queue];
      const failedActions: OfflineAction[] = [];

      for (const action of actionsToProcess) {
        try {
          await executeRequest(
            action.method,
            action.url,
            action.data,
            action.headers
          );

          // Remove successful action from queue
          this.queue = this.queue.filter((a) => a.id !== action.id);
        } catch (error) {
          action.retryCount++;

          if (action.retryCount >= action.maxRetries) {
            // Remove action that exceeded max retries
            this.queue = this.queue.filter((a) => a.id !== action.id);
            console.warn(
              `Offline action ${action.id} failed after ${action.maxRetries} retries:`,
              error
            );
          } else {
            // Keep action for retry
            failedActions.push(action);
          }
        }

        // Add delay between requests to avoid overwhelming the server
        await this.delay(this.config.retryDelay);
      }

      await this.saveQueueToStorage();
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Get current queue status
   */
  public getQueueStatus(): {
    queueLength: number;
    isProcessing: boolean;
    oldestAction?: number;
  } {
    const oldestAction =
      this.queue.length > 0
        ? Math.min(...this.queue.map((a) => a.timestamp))
        : undefined;

    return {
      queueLength: this.queue.length,
      isProcessing: this.isProcessing,
      oldestAction,
    };
  }

  /**
   * Clear all queued actions
   */
  public async clearQueue(): Promise<void> {
    this.queue = [];
    await this.saveQueueToStorage();
  }

  /**
   * Remove specific action from queue
   */
  public async removeAction(actionId: string): Promise<boolean> {
    const initialLength = this.queue.length;
    this.queue = this.queue.filter((a) => a.id !== actionId);

    if (this.queue.length < initialLength) {
      await this.saveQueueToStorage();
      return true;
    }

    return false;
  }

  /**
   * Load queue from persistent storage
   */
  private async loadQueueFromStorage(): Promise<void> {
    if (!this.storage) return;

    try {
      const queueData = await this.storage.getItem(this.config.storageKey);
      if (queueData) {
        this.queue = JSON.parse(queueData);
      }
    } catch (error) {
      console.warn("Failed to load offline queue from storage:", error);
      this.queue = [];
    }
  }

  /**
   * Save queue to persistent storage
   */
  private async saveQueueToStorage(): Promise<void> {
    if (!this.storage) return;

    try {
      await this.storage.setItem(
        this.config.storageKey,
        JSON.stringify(this.queue)
      );
    } catch (error) {
      console.warn("Failed to save offline queue to storage:", error);
    }
  }

  /**
   * Generate unique action ID
   */
  private generateActionId(): string {
    return `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Delay utility
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
