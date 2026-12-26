import type { NextConfig } from "next";

// Static export for GitHub Pages (custom HTTP headers() are unsupported in output: "export").
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
