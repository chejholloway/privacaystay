"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebPropertyService = void 0;
const property_api_1 = require("../property-api");
const web_api_client_1 = require("../platforms/web-api-client");
class WebPropertyService extends property_api_1.PropertyAPI {
    webClient;
    constructor(config) {
        super(config);
        this.webClient = new web_api_client_1.WebAPIClient(config);
    }
    async executeRequest(url, config) {
        return this.webClient["executeRequest"](url, config);
    }
    async getNetworkStatus() {
        return this.webClient["getNetworkStatus"]();
    }
    createImageFormData(images) {
        return this.webClient["createImageFormData"](images);
    }
}
exports.WebPropertyService = WebPropertyService;
