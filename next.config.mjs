/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["node:sqlite"],
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
