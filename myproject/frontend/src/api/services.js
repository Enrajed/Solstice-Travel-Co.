import { apiClient } from "./apiClient.js";
import { appConfig } from "./config.js";
import { destinationPlans, findDestination, findPlan } from "./planData.js";
import { seedStore } from "./seedData.js";

function responseData(response) {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.results)) return response.results;
    return [];
}

export const journeyService = {
    async list(filters = {}) {
        if (appConfig.enableSeedData) return seedStore.listJourneys(filters);
        const search = new URLSearchParams();
        if (filters.query) search.set("search", filters.query);
        if (filters.type && filters.type !== "all") search.set("type", filters.type);
        const suffix = search.toString() ? `?${search.toString()}` : "";
        const response = await apiClient.get(`/journeys/${suffix}`);
        return { data: responseData(response), meta: response?.meta || { source: "backend" } };
    },
};

export const inquiryService = {
    async submit(input) {
        if (appConfig.enableSeedData) return seedStore.createInquiry(input);
        return apiClient.post("/inquiries/", input);
    },
};

export const authService = {
    async login(credentials) {
        if (appConfig.enableSeedData) return seedStore.authenticate(credentials);
        return apiClient.post("/auth/login/", credentials);
    },
};

export const explorationService = {
    async listDestinations() {
        if (appConfig.enableSeedData) return { data: destinationPlans, meta: { source: "seed", count: destinationPlans.length } };
        const response = await apiClient.get("/explore/destinations/");
        return { data: responseData(response), meta: response?.meta || { source: "backend" } };
    },
    async getDestination(destinationId) {
        if (appConfig.enableSeedData) return { data: findDestination(destinationId), meta: { source: "seed" } };
        const response = await apiClient.get(`/explore/destinations/${destinationId}/`);
        return { data: response?.data || response, meta: response?.meta || { source: "backend" } };
    },
    async getPlan(destinationId, planId) {
        if (appConfig.enableSeedData) return { data: findPlan(destinationId, planId), meta: { source: "seed" } };
        const response = await apiClient.get(`/explore/destinations/${destinationId}/plans/${planId}/`);
        return { data: response?.data || response, meta: response?.meta || { source: "backend" } };
    },
};
