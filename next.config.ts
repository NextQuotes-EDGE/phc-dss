import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emits .next/standalone with only the modules the server actually loads at
  // runtime, so the portable bundle ships without dev-only dependencies.
  output: "standalone",
  productionBrowserSourceMaps: false,
};

export default nextConfig;
