import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets a phone on the same Wi-Fi load the dev server (to scan pass QR codes).
  allowedDevOrigins: ["192.168.254.102"],
};

export default nextConfig;
