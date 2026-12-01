import type { NextConfig } from "next";

const PAINEL_URL = "https://rawai-painel.vercel.app";

// The private area: never cached, never framed, and invite links never leak through the Referer.
const PRIVATE_HEADERS = [
  { key: "Cache-Control", value: "private, no-store" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/personal", headers: PRIVATE_HEADERS },
      { source: "/api/personal/:path*", headers: PRIVATE_HEADERS },
    ];
  },
  // Easy address for André's internal painel (RAW AI marketing team). Not linked from the top nav.
  async redirects() {
    return [
      // Straight to the login: one hop when logged out; /entrar sends a logged-in session on to Aprovações.
      { source: "/painel", destination: `${PAINEL_URL}/entrar`, permanent: false },
      { source: "/painel/:path*", destination: `${PAINEL_URL}/:path*`, permanent: false },
    ];
  },
};

export default nextConfig;
