export default {
  output: "standalone",
  devIndicators: false,
  serverExternalPackages: ["pdf-parse", "mammoth", "playwright", "playwright-core"],
  outputFileTracingIncludes: {
    "/api/**": [
      "./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs",
      "./node_modules/@napi-rs/canvas*/**/*",
    ],
  },
};
