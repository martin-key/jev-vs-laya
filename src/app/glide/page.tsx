import type { Metadata } from "next";
import { GlideArena } from "./GlideArena";

export const metadata: Metadata = { title: "Glide · Jev vs Laya" };

export default function GlidePage() {
  return <GlideArena />;
}
