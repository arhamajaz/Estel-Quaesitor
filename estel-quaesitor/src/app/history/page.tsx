"use client";

import Link from "next/link";
import { HistoryList } from "@/components/history/HistoryList";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function HistoryPage() {
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";
  const isBootstrapping = status === "loading";

  if (isBootstrapping) {
    return (
      <section className="mx-auto w-full max-w-5xl px-4 py-10 md:px-8">
        <p className="text-zinc-400">Loading your profile...</p>
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-5xl items-center justify-center px-4 py-10 md:px-8">
        <Card className="w-full max-w-xl border-zinc-800 bg-zinc-950/80">
          <CardHeader>
            <CardTitle className="text-zinc-100">Login Required</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-zinc-400">
              Your analysis history is private to your account. Log in to view saved reports.
            </p>
            <Button asChild className="bg-emerald-500 text-black hover:bg-emerald-400">
              <Link href="/login">Go to Login</Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10 md:px-8">
      <h1 className="mb-6 text-3xl font-semibold tracking-tight text-zinc-100">Analysis History</h1>
      <HistoryList limit={10} />
    </section>
  );
}
