import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  devIndicators: false,
  serverExternalPackages: ["firebase-admin"],
  experimental: {
    agentUpgrade: false
  }
};

export default nextConfig;
