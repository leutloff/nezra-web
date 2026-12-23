import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Both flags are needed to stop `next dev` from appending to AGENTS.md.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
