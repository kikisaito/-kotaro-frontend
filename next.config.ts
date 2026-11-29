import type { NextConfig } from "next";
import { STATIC_SECURITY_HEADERS } from "./src/lib/security/headers";

// ADR-005: CSP con nonce por petición (src/proxy.ts). El nonce exige render
// dinámico, así que el prerenderizado parcial (cacheComponents) queda apagado:
// Next documenta que es incompatible con la CSP con nonce.
const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
  images: { unoptimized: true, remotePatterns: [] },
  // Cabeceras fijas en todo, también en /_next/static (la CSP la pone src/proxy.ts).
  async headers() {
    return [{ source: "/:path*", headers: [...STATIC_SECURITY_HEADERS] }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
