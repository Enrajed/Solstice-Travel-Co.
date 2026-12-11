const sourceConfig = globalThis.SOLSTICE_CONFIG || {};
const viteConfig = import.meta.env || {};

function asBoolean(value, fallback) {
    if (value === undefined || value === null || value === "") return fallback;
    return ["1", "true", "yes", "on"].includes(String(value).toLowerCase());
}

function readGoogleMapsApiKey() {
    const key = String(sourceConfig.googleMapsApiKey || viteConfig.VITE_GOOGLE_MAPS_API_KEY || "").trim();
    return key && key !== "your-google-maps-key" ? key : "";
}

export const appConfig = Object.freeze({
    apiBaseUrl: String(sourceConfig.apiBaseUrl || viteConfig.VITE_API_BASE_URL || "/api").replace(/\/$/, ""),
    googleMapsApiKey: readGoogleMapsApiKey(),
    enableSeedData: typeof sourceConfig.enableSeedData === "boolean"
        ? sourceConfig.enableSeedData
        : asBoolean(viteConfig.VITE_ENABLE_SEED_DATA, true),
});
