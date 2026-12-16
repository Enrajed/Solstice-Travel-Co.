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

function readGoogleClientId() {
    const id = String(sourceConfig.googleClientId || viteConfig.VITE_GOOGLE_CLIENT_ID || "").trim();
    return id && id !== "CHANGE_ME" ? id : "";
}

export const appConfig = Object.freeze({
    apiBaseUrl: String(sourceConfig.apiBaseUrl || viteConfig.VITE_API_BASE_URL || "/api").replace(/\/$/, ""),
    googleMapsApiKey: readGoogleMapsApiKey(),
    googleClientId: readGoogleClientId(),
    enableSeedData: typeof sourceConfig.enableSeedData === "boolean"
        ? sourceConfig.enableSeedData
        : asBoolean(viteConfig.VITE_ENABLE_SEED_DATA, true),
});
