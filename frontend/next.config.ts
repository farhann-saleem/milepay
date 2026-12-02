import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
  // The clickable prototype app is plain HTML in public/demo/. It loads its files with relative
  // paths, so /demo/ must keep its trailing slash and serve index.html.
  skipTrailingSlashRedirect: true,
  async rewrites() {
    return [{ source: "/demo/", destination: "/demo/index.html" }];
  },
};

export default nextConfig;
