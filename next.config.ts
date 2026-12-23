import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components are off: the Cloudflare adapter (OpenNext) doesn't fully
  // support them yet. The home page is still prerendered as static HTML.
  // The Docker image sets NEXT_OUTPUT=standalone to ship a minimal server.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 90],
  },
};

export default nextConfig;
