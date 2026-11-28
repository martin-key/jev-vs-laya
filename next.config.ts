import type { NextConfig } from "next";

/**
 * Static export: the app is frontend-only and can be hosted on any static
 * host (GitHub Pages, Vercel, Netlify, S3, …). Set NEXT_PUBLIC_BASE_PATH when
 * serving from a sub-path such as https://user.github.io/jev-vs-laya.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
