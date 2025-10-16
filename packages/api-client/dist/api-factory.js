"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.APIFactory = void 0;
exports.createAPIServices = createAPIServices;
const web_property_service_1 = require("./services/web-property-service");
const mobile_property_service_1 = require("./services/mobile-property-service");
class APIFactory {
    static instance;
    platform;
    config;
    constructor(platform, config) {
        this.platform = platform;
        this.config = config;
    }
    static initialize(platform, config) {
        if (!APIFactory.instance) {
            APIFactory.instance = new APIFactory(platform, config);
        }
        return APIFactory.instance;
    }
    static getInstance() {
        if (!APIFactory.instance) {
            throw new Error('APIFactory must be initialized before use');
        }
        return APIFactory.instance;
    }
    createServices() {
        switch (this.platform) {
            case 'web':
                return {
                    property: new web_property_service_1.WebPropertyService(this.config),
                };
            case 'mobile':
                return {
                    property: new mobile_property_service_1.MobilePropertyService(this.config),
                };
            default:
                throw new Error(`Unsupported platform: ${this.platform}`);
        }
    }
    updateConfig(config) {
        this.config = { ...this.config, ...config };
    }
    getPlatform() {
        return this.platform;
    }
}
exports.APIFactory = APIFactory;
// Convenience function for initializing API services
function createAPIServices(platform, config) {
    const factory = APIFactory.initialize(platform, config);
    return factory.createServices();
}
