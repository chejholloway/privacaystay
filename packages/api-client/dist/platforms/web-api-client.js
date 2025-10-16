"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebAPIClient = void 0;
const base_api_client_1 = require("../base-api-client");
class WebAPIClient extends base_api_client_1.BaseAPIClient {
    constructor(config) {
        super(config);
    }
    /**
     * Execute HTTP request using fetch API
     */
    async executeRequest(url, config) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), config.timeout || 10000);
        try {
            const response = await fetch(url, {
                method: config.method || "GET",
                headers: config.headers,
                body: config.body,
                signal: controller.signal,
            });
            clearTimeout(timeoutId);
            const data = await response.json();
            if (!response.ok) {
                throw new base_api_client_1.APIError(data.code || "HTTP_ERROR", data.message || `HTTP ${response.status}`, response.status, data);
            }
            return {
                data,
                success: true,
                message: data.message,
            };
        }
        catch (error) {
            clearTimeout(timeoutId);
            if (error instanceof base_api_client_1.APIError) {
                throw error;
            }
            if (error.name === "AbortError") {
                throw new base_api_client_1.APIError("TIMEOUT_ERROR", "Request timeout", 408);
            }
            throw new base_api_client_1.APIError("NETWORK_ERROR", "Network request failed", 0, error);
        }
    }
    /**
     * Check network connectivity for web
     */
    async getNetworkStatus() {
        return {
            isOnline: navigator.onLine,
            connectionType: this.getConnectionType(),
        };
    }
    /**
     * Get connection type from navigator
     */
    getConnectionType() {
        // @ts-ignore - navigator.connection is experimental
        const connection = navigator.connection ||
            navigator.mozConnection ||
            navigator.webkitConnection;
        if (!connection) {
            return "unknown";
        }
        const type = connection.type || connection.effectiveType;
        if (type === "wifi")
            return "wifi";
        if (type === "cellular" || type.includes("g"))
            return "cellular";
        if (type === "ethernet")
            return "ethernet";
        return "unknown";
    }
    /**
     * Create form data for image uploads (web)
     */
    createImageFormData(images) {
        const formData = new FormData();
        images.forEach((image, index) => {
            if (typeof image === "object" && image.constructor.name === "File") {
                formData.append(`image_${index}`, image);
            }
            else {
                // Handle base64 strings or URLs
                formData.append(`image_${index}`, image);
            }
        });
        return formData;
    }
    /**
     * Create form data for avatar upload (web)
     */
    createAvatarFormData(image) {
        const formData = new FormData();
        if (typeof image === "object" && image.constructor.name === "File") {
            formData.append("avatar", image);
        }
        else {
            formData.append("avatar", image);
        }
        return formData;
    }
}
exports.WebAPIClient = WebAPIClient;
