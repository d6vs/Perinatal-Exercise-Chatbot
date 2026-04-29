import type { Metadata } from "next";
import { JetBrains_Mono, Geist } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

const fontMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Knowledge Companion · Perinatal Exercise Specialist",
  description:
    "Ask the textbook — retrieve passages directly from the indexed Perinatal Exercise Specialist with chapter, sub-section and page references on every result.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("font-sans", geist.variable, fontMono.variable)}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
