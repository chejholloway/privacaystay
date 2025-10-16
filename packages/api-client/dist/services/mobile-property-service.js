"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MobilePropertyService = void 0;
const property_api_1 = require("../property-api");
const mobile_api_client_1 = require("../platforms/mobile-api-client");
class MobilePropertyService extends property_api_1.PropertyAPI {
    mobileClient;
    constructor(config) {
        super(config);
        this.mobileClient = new mobile_api_client_1.MobileAPIClient(config);
    }
    async executeRequest(url, config) {
        return this.mobileClient['executeRequest'](url, config);
    }
    async getNetworkStatus() {
        return this.mobileClient['getNetworkStatus']();
    }
    createImageFormData(images) {
        return this.mobileClient['createImageFormData'](images);
    }
}
exports.MobilePropertyService = MobilePropertyService;
