import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The black "N" badge is only ever rendered by `next dev`; a production build never shows it.
  // Hiding the idle badge in development too keeps demos clean. Compile and runtime errors still appear.
  devIndicators: false,
  // No browser source maps in production (they are off by default; stated explicitly).
  productionBrowserSourceMaps: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
