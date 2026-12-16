import { defineConfig, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "qr-code-generator",
    compatibilityDate: "2026-12-17",
    workersDev: false,
    previewUrls: false,
    triggers: [triggers.fetch({ pattern: "qr.takumi-tokunaga.com/*" })],
    assets: { notFoundHandling: "single-page-application" },
  },
});
