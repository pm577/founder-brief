import type { Metadata } from "next";
import { Instrument_Serif, Manrope, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--display" });
const text = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--text" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["500", "700"], variable: "--mono" });

export const metadata: Metadata = { title: "Founder brief", description: "A founder newsletter that learns from every pulse check." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
