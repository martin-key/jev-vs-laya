import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

/**
 * Production: a static export that any static host can serve. Set
 * NEXT_PUBLIC_BASE_PATH when serving from a sub-path such as
 * https://user.github.io/jev-vs-laya.
 *
 * Development (`npm run dev`): also serves `src/app/api/proxy/route.dev.ts`, a
 * local proxy that forwards API calls server-side, so APIs without browser
 * CORS support work. Files ending in `.dev.ts` are only routes in dev.
 *
 * Cloudflare (`npm run build:cloudflare`): the same static export, with the
 * browser pointed at the proxy that the Worker in `src/worker/` serves next to
 * the site. NEXT_PUBLIC_API_PROXY overrides the proxy path in any build.
 */
const CLOUDFLARE_PROXY = "/api/proxy/";

export default function config(phase: string): NextConfig {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;
  return {
    ...(isDev ? {} : { output: "export" }),
    pageExtensions: isDev ? ["tsx", "ts", "dev.ts"] : ["tsx", "ts"],
    basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
    images: { unoptimized: true },
    trailingSlash: true,
    env: {
      NEXT_PUBLIC_DEV_PROXY: isDev
        ? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/proxy/`
        : (process.env.NEXT_PUBLIC_API_PROXY ??
          (process.env.npm_lifecycle_event === "build:cloudflare" ? CLOUDFLARE_PROXY : "")),
    },
  };
}
