/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
