import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Providers } from "@/app/providers";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "TruthLens | AI Credibility Analysis",
  description:
    "Analyze articles with explainable AI, fact-check evidence, and domain trust signals.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={cn(
          "min-h-screen bg-background antialiased selection:bg-primary/20 selection:text-primary"
        )}
      >
        <Providers>
          <Navbar />
          <main className="flex-1">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}
