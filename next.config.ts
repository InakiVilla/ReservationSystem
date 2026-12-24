import type { NextConfig } from "next";

// No full script/style CSP yet: GSAP and the theme set inline styles, so one needs testing first.
// frame-ancestors alone stops other sites framing the admin desk (clickjacking).
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  // Lets a phone on the same Wi-Fi load the dev server (to scan pass QR codes).
  allowedDevOrigins: ["192.168.254.102"],
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
