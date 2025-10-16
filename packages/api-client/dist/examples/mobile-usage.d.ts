/**
 * Example usage of the Mobile API Client
 * This file demonstrates how to set up and use the mobile API client
 * in a React Native application
 */
import { MobileAPIClient } from '../platforms/mobile-api-client';
export declare function createBasicMobileClient(): MobileAPIClient;
export declare function createAuthenticatedMobileClient(token: string): MobileAPIClient;
export declare function createCustomMobileClient(): MobileAPIClient;
export declare class MobileAuthService {
    private apiClient;
    constructor();
    login(email: string, password: string): Promise<{
        token?: string;
        user?: any;
    }>;
    logout(): Promise<void>;
    refreshToken(): Promise<string>;
}
export declare class MobilePropertyService {
    private apiClient;
    constructor(apiClient: MobileAPIClient);
    searchProperties(params: {
        location?: string;
        checkIn?: string;
        checkOut?: string;
        guests?: number;
        priceMin?: number;
        priceMax?: number;
    }): Promise<any[]>;
    favoriteProperty(propertyId: string): Promise<{
        success: boolean;
    } | {
        queued: boolean;
    }>;
}
