import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VOXASEC — Runtime Behaviour Firewall & AI Code Analyzer",
  description:
    "Zero-Trust Guardrails for Autonomous AI Coding Agents. Inspect AI-generated code for security vulnerabilities, bugs, hallucinated packages, and risky patterns.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[#0A0A0A] text-white antialiased selection:bg-[#F43F3A]/30 selection:text-white">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
