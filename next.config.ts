import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // In Codespaces, requests are proxied so x-forwarded-host is the public
    // *.app.github.dev domain while the browser's actual Origin stays
    // localhost:3000. allowedOrigins must list that Origin value, not the
    // forwarded host.
    serverActions: {
      allowedOrigins: ["localhost:3000", "*.app.github.dev"],
    },
  },
};

export default nextConfig;
