import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  devIndicators: false,
  serverExternalPackages: ["firebase-admin"],
  experimental: {
    agentUpgrade: false
  }
};

export default nextConfig;
