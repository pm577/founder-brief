import type { Metadata } from "next";
import { Red_Hat_Display, Red_Hat_Text } from "next/font/google";
import "./globals.css";

const display = Red_Hat_Display({ subsets: ["latin"], weight: ["500", "700", "800"], variable: "--display" });
const text = Red_Hat_Text({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--text" });

export const metadata: Metadata = { title: "Founder brief", description: "A founder newsletter that learns from every pulse check." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}
