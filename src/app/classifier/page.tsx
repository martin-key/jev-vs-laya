import type { Metadata } from "next";
import { ClassifierArena } from "./ClassifierArena";

export const metadata: Metadata = { title: "Document classifier · Jev vs Laya" };

export default function ClassifierPage() {
  return <ClassifierArena />;
}
