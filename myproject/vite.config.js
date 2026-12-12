import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const projectRoot = path.resolve(import.meta.dirname);

export default defineConfig({
    root: path.resolve(projectRoot, "frontend"),
    envDir: path.resolve(projectRoot, ".."),
    base: "/static/react/",
    plugins: [react()],
    server: {
        fs: { allow: [projectRoot] },
        proxy: {
            "/api": "http://127.0.0.1:8000",
            "/static": "http://127.0.0.1:8000",
        },
    },
    build: {
        outDir: path.resolve(projectRoot, "static/react"),
        emptyOutDir: true,
        cssCodeSplit: false,
        rollupOptions: {
            output: {
                entryFileNames: "assets/app.js",
                chunkFileNames: "assets/[name].js",
                assetFileNames: (assetInfo) => (
                    assetInfo.name?.endsWith(".css") ? "assets/app.css" : "assets/[name][extname]"
                ),
            },
        },
    },
});
