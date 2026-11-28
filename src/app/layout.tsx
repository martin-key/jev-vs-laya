import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { SettingsDialog } from "@/components/SettingsDialog";
import { SettingsProvider } from "@/lib/settings";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Jev vs Laya · Decision model arena by encorp.ai",
  description:
    "Watch two AI decision models, Jev and Laya, classify documents, play Snake and fly a glider side by side, with live cost counters. Made by encorp.ai.",
  metadataBase: new URL("https://encorp.ai"),
  openGraph: {
    title: "Jev vs Laya · Decision model arena",
    description: "Side-by-side demos of two AI decision models, with live cost counters.",
    siteName: "encorp.ai",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} min-h-dvh antialiased`}>
        <div className="aurora" aria-hidden />
        <SettingsProvider>
          <div className="flex min-h-dvh flex-col">
            <Header />
            <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 sm:px-6">{children}</main>
            <Footer />
          </div>
          <SettingsDialog />
        </SettingsProvider>
      </body>
    </html>
  );
}
