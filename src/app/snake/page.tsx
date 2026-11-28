import type { Metadata } from "next";
import { SnakeArena } from "./SnakeArena";

export const metadata: Metadata = { title: "Snake · Jev vs Laya" };

export default function SnakePage() {
  return <SnakeArena />;
}
