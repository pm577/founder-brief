import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const text = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--text" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["500", "600"], variable: "--mono" });

export const metadata: Metadata = { title: "Founder brief", description: "A founder newsletter that learns from every pulse check." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${text.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
