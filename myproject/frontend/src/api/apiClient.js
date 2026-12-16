import { appConfig } from "./config.js";

function getCookie(name) {
    const cookies = document.cookie ? document.cookie.split("; ") : [];
    const cookie = cookies.find((item) => item.startsWith(`${name}=`));
    return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : "";
}

let inMemoryAccessToken = "";

export function setAccessToken(token) {
    inMemoryAccessToken = token || "";
    try {
        if (token) window.sessionStorage.setItem("solstice_access_token", token);
        else window.sessionStorage.removeItem("solstice_access_token");
    } catch {
        // Ignore storage errors in restricted contexts.
    }
}

function getAccessToken() {
    if (inMemoryAccessToken) return inMemoryAccessToken;
    try {
        return window.sessionStorage.getItem("solstice_access_token") || "";
    } catch {
        return "";
    }
}

function buildUrl(path) {
    if (/^https?:\/\//i.test(path)) return path;
    return `${appConfig.apiBaseUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

export class ApiError extends Error {
    constructor(message, { status = 0, code = "API_ERROR", cause } = {}) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.code = code;
        this.cause = cause;
    }
}

async function request(path, options = {}) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), options.timeout || 10000);
    const headers = new Headers(options.headers || {});
    const token = getAccessToken();
    const isFormData = options.body instanceof FormData;

    headers.set("Accept", "application/json");
    if (token) headers.set("Authorization", `Bearer ${token}`);
    if (!isFormData && options.body !== undefined) headers.set("Content-Type", "application/json");
    if (!/^https?:\/\//i.test(path) && options.method && options.method !== "GET") {
        const csrfToken = getCookie("csrftoken");
        if (csrfToken) headers.set("X-CSRFToken", csrfToken);
    }

    try {
        const response = await fetch(buildUrl(path), {
            ...options,
            headers,
            body: isFormData || options.body === undefined ? options.body : JSON.stringify(options.body),
            signal: controller.signal,
            credentials: "same-origin",
        });
        const rawBody = await response.text();
        let body = null;
        try {
            body = rawBody ? JSON.parse(rawBody) : null;
        } catch {
            body = { data: rawBody };
        }

        if (response.status === 401 && !options._retried && !path.includes("/auth/token/refresh/") && !path.includes("/auth/google/")) {
            try {
                const refreshResponse = await fetch(buildUrl("/auth/token/refresh/"), {
                    method: "POST",
                    headers: {
                        Accept: "application/json",
                        "Content-Type": "application/json",
                        "X-CSRFToken": getCookie("csrftoken"),
                    },
                    body: JSON.stringify({}),
                    credentials: "include",
                });
                if (refreshResponse.ok) {
                    const refreshBody = await refreshResponse.json();
                    if (refreshBody?.access) {
                        setAccessToken(refreshBody.access);
                        return request(path, { ...options, _retried: true });
                    }
                }
            } catch {
                // Fall through to unauthorized handling.
            }
            setAccessToken("");
            window.dispatchEvent(new CustomEvent("solstice:unauthorized"));
        } else if (response.status === 401) {
            window.dispatchEvent(new CustomEvent("solstice:unauthorized"));
        }
        if (!response.ok) {
            throw new ApiError(body?.error || `Request failed with status ${response.status}.`, {
                status: response.status,
                code: body?.code,
            });
        }
        return body;
    } catch (error) {
        if (error instanceof ApiError) throw error;
        if (error.name === "AbortError") {
            throw new ApiError("The request timed out. Please try again.", { code: "TIMEOUT", cause: error });
        }
        throw new ApiError("The service is unavailable. Check your connection and try again.", {
            code: "NETWORK_ERROR",
            cause: error,
        });
    } finally {
        window.clearTimeout(timeout);
    }
}

export const apiClient = {
    get: (path, options = {}) => request(path, { ...options, method: "GET" }),
    post: (path, body, options = {}) => request(path, { ...options, method: "POST", body }),
    setAccessToken(token) {
        try {
            if (token) window.sessionStorage.setItem("solstice_access_token", token);
            else window.sessionStorage.removeItem("solstice_access_token");
        } catch {
            return false;
        }
        return true;
    },
    clearAccessToken() {
        try {
            window.sessionStorage.removeItem("solstice_access_token");
        } catch {
            return false;
        }
        return true;
    },
};
