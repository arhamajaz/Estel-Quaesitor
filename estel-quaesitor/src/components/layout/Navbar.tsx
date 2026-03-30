"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/", label: "Dashboard" },
  { href: "/analyze", label: "Trending News" },
  { href: "/history", label: "History" },
  { href: "/about", label: "About" },
];

function navLinkClass(isActive: boolean): string {
  return `rounded-md px-3 py-2 text-sm transition ${
    isActive
      ? "bg-zinc-800 text-zinc-100"
      : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
  }`;
}

export function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const isAuthenticated = status === "authenticated";
  const user = session?.user;
  const logout = () => signOut();

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-black/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 md:px-8">
        <Link href="/" className="flex items-center gap-2">
          <span className="rounded-lg bg-emerald-500/20 p-1.5 text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <span className="text-lg font-semibold tracking-tight text-zinc-100">TruthLens</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={navLinkClass(pathname === item.href)}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
              <span className="hidden text-xs text-zinc-400 sm:inline">{user?.email}</span>
              <Button
                variant="ghost"
                onClick={logout}
                className="text-zinc-200 hover:bg-zinc-900 hover:text-zinc-100"
              >
                Logout
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" className="text-zinc-200 hover:bg-zinc-900">
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild className="bg-emerald-500 text-black hover:bg-emerald-400">
                <Link href="/signup">Sign Up</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
