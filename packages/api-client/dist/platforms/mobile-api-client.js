"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MobileAPIClient = void 0;
const base_api_client_1 = require("../base-api-client");
class MobileAPIClient extends base_api_client_1.BaseAPIClient {
    constructor(config) {
        super(config);
    }
    /**
     * Execute HTTP request using fetch API (React Native compatible)
     */
    async executeRequest(url, config) {
        try {
            const response = await fetch(url, {
                method: config.method || 'GET',
                headers: config.headers,
                body: config.body,
            });
            const data = await response.json();
            if (!response.ok) {
                throw new base_api_client_1.APIError(data.code || 'HTTP_ERROR', data.message || `HTTP ${response.status}`, response.status, data);
            }
            return {
                data,
                success: true,
                message: data.message
            };
        }
        catch (error) {
            if (error instanceof base_api_client_1.APIError) {
                throw error;
            }
            throw new base_api_client_1.APIError('NETWORK_ERROR', 'Network request failed', 0, error);
        }
    }
    /**
     * Check network connectivity for mobile (requires NetInfo)
     */
    async getNetworkStatus() {
        // This would use @react-native-async-storage/async-storage or similar
        // For now, return a default implementation
        return {
            isOnline: true, // Would be determined by NetInfo
            connectionType: 'unknown'
        };
    }
    /**
     * Create form data for image uploads (mobile)
     */
    createImageFormData(images) {
        // For React Native, this would create FormData with file URIs
        const formData = new FormData();
        images.forEach((image, index) => {
            if (typeof image === 'string') {
                // Handle file URI or base64
                formData.append(`image_${index}`, {
                    uri: image,
                    type: 'image/jpeg',
                    name: `image_${index}.jpg`,
                });
            }
            else {
                formData.append(`image_${index}`, image);
            }
        });
        return formData;
    }
    /**
     * Create form data for avatar upload (mobile)
     */
    createAvatarFormData(image) {
        const formData = new FormData();
        if (typeof image === 'string') {
            formData.append('avatar', {
                uri: image,
                type: 'image/jpeg',
                name: 'avatar.jpg',
            });
        }
        else {
            formData.append('avatar', image);
        }
        return formData;
    }
}
exports.MobileAPIClient = MobileAPIClient;
