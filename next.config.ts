import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    webpackBuildWorker: false,
  },
  env: {
    NEXT_TELEMETRY_DISABLED: "1",
  },
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
