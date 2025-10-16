import type { APIResponse } from "../types";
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
export declare class MobileOfflineService {
    private queue;
    private isProcessing;
    private storage;
    private config;
    constructor(config?: Partial<OfflineServiceConfig>);
    /**
     * Initialize storage for offline actions
     */
    private initializeStorage;
    /**
     * Add action to offline queue
     */
    queueAction(method: string, url: string, data?: any, headers?: Record<string, string>): Promise<string>;
    /**
     * Process offline queue when network is restored
     */
    processQueue(executeRequest: (method: string, url: string, data?: any, headers?: Record<string, string>) => Promise<APIResponse<any>>): Promise<void>;
    /**
     * Get current queue status
     */
    getQueueStatus(): {
        queueLength: number;
        isProcessing: boolean;
        oldestAction?: number;
    };
    /**
     * Clear all queued actions
     */
    clearQueue(): Promise<void>;
    /**
     * Remove specific action from queue
     */
    removeAction(actionId: string): Promise<boolean>;
    /**
     * Load queue from persistent storage
     */
    private loadQueueFromStorage;
    /**
     * Save queue to persistent storage
     */
    private saveQueueToStorage;
    /**
     * Generate unique action ID
     */
    private generateActionId;
    /**
     * Delay utility
     */
    private delay;
}
