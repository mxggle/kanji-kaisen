import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // React <ViewTransition> for page changes and shared elements (components/Motion).
  experimental: { viewTransition: true },
  async headers() {
    // The gallery's ink files never change under one version (INK_VERSION, lib/gallery/kanji.ts).
    return [{ source: "/gallery/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
  },
  async redirects() {
    return [
      // The heatmap became /browse.
      { source: "/heatmap", destination: "/browse", permanent: false },
    ];
  },
};

export default nextConfig;
