import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-screen-2xl items-center">
        <Link href="/" className="mr-6 flex items-center space-x-2">
          <ShieldCheck className="h-6 w-6 text-primary" />
          <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-primary to-primary-foreground bg-clip-text text-transparent">
            TruthLens
          </span>
        </Link>
        <nav className="flex flex-1 items-center space-x-8 text-sm font-medium">
          <Link
            href="/analyze"
            className="px-3 py-2 transition-all hover:text-foreground/80 text-foreground/60 hover:border border-transparent hover:border-blue-400 rounded"
          >
            Analyze
          </Link>
          <Link
            href="/learn"
            className="px-3 py-2 transition-all hover:text-foreground/80 text-foreground/60 hover:border border-transparent hover:border-blue-400 rounded"
          >
            Learn
          </Link>
          <Link
            href="/about"
            className="px-3 py-2 transition-all hover:text-foreground/80 text-foreground/60 hover:border border-transparent hover:border-blue-400 rounded"
          >
            About
          </Link>
        </nav>
      </div>
    </header>
  );
}
