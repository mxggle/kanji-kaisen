import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // React <ViewTransition> for page changes and shared elements (components/Motion).
  experimental: { viewTransition: true },
  async headers() {
    // The gallery's ink files never change under one version (INK_VERSION, lib/gallery/kanji.ts).
    return [{ source: "/gallery/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
  },
  async rewrites() {
    // Baidu links to kanji pages with the UTF-8 bytes encoded twice (乞 as %C3%A4%C2%B9%C2%9E).
    // Only those addresses reach the handler, which redirects to the real page.
    return { beforeFiles: [{ source: "/kanji/:bad(%C3%A[3-9].*)", destination: "/repair-kanji?path=:bad" }], afterFiles: [], fallback: [] };
  },
  async redirects() {
    return [
      // The heatmap became /browse.
      { source: "/heatmap", destination: "/browse", permanent: false },
    ];
  },
};

export default nextConfig;
