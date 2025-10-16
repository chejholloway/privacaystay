"use strict";
const __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    let desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
const __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
const __importStar = (this && this.__importStar) || (function () {
    let ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            const ar = [];
            for (const k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        const result = {};
        if (mod != null) for (let k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.MobileOfflineService = void 0;
// Helper function to safely import optional dependencies
async function safeImport(moduleName) {
    try {
        return await Promise.resolve(`${moduleName}`).then(s => __importStar(require(s)));
    }
    catch {
        return null;
    }
}
class MobileOfflineService {
    queue = [];
    isProcessing = false;
    storage = null;
    config;
    constructor(config = {}) {
        this.config = {
            maxQueueSize: 100,
            maxRetries: 3,
            retryDelay: 1000,
            storageKey: 'offline_actions_queue',
            ...config,
        };
        this.initializeStorage();
    }
    /**
     * Initialize storage for offline actions
     */
    async initializeStorage() {
        try {
            // Try Expo SecureStore first
            const SecureStore = await safeImport('expo-secure-store');
            if (SecureStore) {
                this.storage = {
                    getItem: (key) => SecureStore.getItemAsync(key),
                    setItem: (key, value) => SecureStore.setItemAsync(key, value),
                    removeItem: (key) => SecureStore.deleteItemAsync(key),
                };
            }
            else {
                // Fallback to AsyncStorage
                const AsyncStorage = await safeImport('@react-native-async-storage/async-storage');
                if (AsyncStorage) {
                    const storage = AsyncStorage.default || AsyncStorage;
                    this.storage = {
                        getItem: (key) => storage.getItem(key),
                        setItem: (key, value) => storage.setItem(key, value),
                        removeItem: (key) => storage.removeItem(key),
                    };
                }
            }
            // Load existing queue from storage
            await this.loadQueueFromStorage();
        }
        catch (error) {
            console.warn('Failed to initialize offline storage:', error);
        }
    }
    /**
     * Add action to offline queue
     */
    async queueAction(method, url, data, headers) {
        const action = {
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
    async processQueue(executeRequest) {
        if (this.isProcessing || this.queue.length === 0) {
            return;
        }
        this.isProcessing = true;
        try {
            const actionsToProcess = [...this.queue];
            const failedActions = [];
            for (const action of actionsToProcess) {
                try {
                    await executeRequest(action.method, action.url, action.data, action.headers);
                    // Remove successful action from queue
                    this.queue = this.queue.filter(a => a.id !== action.id);
                }
                catch (error) {
                    action.retryCount++;
                    if (action.retryCount >= action.maxRetries) {
                        // Remove action that exceeded max retries
                        this.queue = this.queue.filter(a => a.id !== action.id);
                        console.warn(`Offline action ${action.id} failed after ${action.maxRetries} retries:`, error);
                    }
                    else {
                        // Keep action for retry
                        failedActions.push(action);
                    }
                }
                // Add delay between requests to avoid overwhelming the server
                await this.delay(this.config.retryDelay);
            }
            await this.saveQueueToStorage();
        }
        finally {
            this.isProcessing = false;
        }
    }
    /**
     * Get current queue status
     */
    getQueueStatus() {
        const oldestAction = this.queue.length > 0
            ? Math.min(...this.queue.map(a => a.timestamp))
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
    async clearQueue() {
        this.queue = [];
        await this.saveQueueToStorage();
    }
    /**
     * Remove specific action from queue
     */
    async removeAction(actionId) {
        const initialLength = this.queue.length;
        this.queue = this.queue.filter(a => a.id !== actionId);
        if (this.queue.length < initialLength) {
            await this.saveQueueToStorage();
            return true;
        }
        return false;
    }
    /**
     * Load queue from persistent storage
     */
    async loadQueueFromStorage() {
        if (!this.storage)
            return;
        try {
            const queueData = await this.storage.getItem(this.config.storageKey);
            if (queueData) {
                this.queue = JSON.parse(queueData);
            }
        }
        catch (error) {
            console.warn('Failed to load offline queue from storage:', error);
            this.queue = [];
        }
    }
    /**
     * Save queue to persistent storage
     */
    async saveQueueToStorage() {
        if (!this.storage)
            return;
        try {
            await this.storage.setItem(this.config.storageKey, JSON.stringify(this.queue));
        }
        catch (error) {
            console.warn('Failed to save offline queue to storage:', error);
        }
    }
    /**
     * Generate unique action ID
     */
    generateActionId() {
        return `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    /**
     * Delay utility
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
exports.MobileOfflineService = MobileOfflineService;
