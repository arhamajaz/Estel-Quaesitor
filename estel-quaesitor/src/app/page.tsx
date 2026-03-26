"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import { BackgroundPaths } from "@/components/ui/background-paths";

const DRAFT_STORAGE_KEY = "truthlens:draft_analyze";

export default function HomePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user;
  const [mode, setMode] = useState<"url" | "text">("url");
  const [content, setContent] = useState("");

  const startAnalysis = () => {
    if (!content.trim()) {
      return;
    }
    window.localStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({
        type: mode,
        content: content.trim(),
      })
    );
    router.push("/analyze");
  };

  return (
    <BackgroundPaths title="TruthLens">
      <div className="w-full max-w-4xl mx-auto relative z-20 text-left">
        <div className="mb-8 space-y-4">
          <p className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs uppercase tracking-[0.18em] text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            AI-powered media credibility lab
          </p>
          <p className="max-w-3xl text-zinc-400 md:text-lg">
            Paste a URL or article text to generate a trust score, sentence-level explainability,
            fact-check evidence, and domain OSINT signals in seconds.
          </p>
          {user && (
            <p className="text-sm text-cyan-300">
              Signed in as <span className="font-medium">{user.email}</span>
            </p>
          )}
        </div>

        <Card className="border-zinc-800 bg-zinc-950/80 backdrop-blur-sm">
          <CardContent className="space-y-5 pt-6">
            <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-1">
              <button
                type="button"
                onClick={() => setMode("url")}
                className={`rounded-md px-4 py-2 text-sm font-medium transition ${
                  mode === "url"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                URL
              </button>
              <button
                type="button"
                onClick={() => setMode("text")}
                className={`rounded-md px-4 py-2 text-sm font-medium transition ${
                  mode === "text"
                    ? "bg-cyan-500/20 text-cyan-300"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Text
              </button>
            </div>

            {mode === "url" ? (
              <Input
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Paste article URL..."
                className="h-12 border-zinc-700 bg-zinc-900 text-zinc-100 placeholder:text-zinc-500"
              />
            ) : (
              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Paste article text..."
                className="min-h-40 w-full rounded-md border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none ring-0 transition focus:border-emerald-500"
              />
            )}

            <Button
              onClick={startAnalysis}
              disabled={!content.trim()}
              className="h-11 w-full bg-emerald-500 font-semibold text-black hover:bg-emerald-400 sm:w-auto"
            >
              Start Analysis
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </BackgroundPaths>
  );
}
