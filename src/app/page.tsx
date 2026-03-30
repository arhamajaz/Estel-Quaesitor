"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const DRAFT_STORAGE_KEY = "truthlens:draft_analyze";

export default function HomePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [mode, setMode] = useState<"url" | "text">("url");
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");

  const startAnalysis = () => {
    if (!content.trim()) {
      return;
    }
    window.localStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({
        type: mode,
        content: content.trim(),
        title: title.trim(),
      })
    );
    router.push("/analyze");
  };

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 md:px-8 md:py-14">
      <div className="space-y-4">
        <p className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs uppercase tracking-[0.18em] text-emerald-300">
          <Sparkles className="h-3.5 w-3.5" />
          AI-powered media credibility lab
        </p>
        <h1 className="max-w-4xl text-4xl font-semibold tracking-tight text-zinc-100 md:text-5xl">
          TruthLens helps you verify what you read before you share it.
        </h1>
        <p className="max-w-3xl text-zinc-400">
          Paste a URL or article text to generate a trust score, sentence-level explainability,
          fact-check evidence, and domain OSINT signals in seconds.
        </p>
        {user && (
          <p className="text-sm text-cyan-300">
            Signed in as <span className="font-medium">{user.email}</span>
          </p>
        )}
      </div>

      <Card className="border-zinc-800 bg-zinc-950/80">
        <CardContent className="space-y-5 pt-6">
          <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-1">
            <button
              type="button"
              onClick={() => setMode("url")}
              className={`rounded-md px-4 py-2 text-sm font-medium transition ${
                mode === "url"
                  ? "bg-emerald-500/20 text-emerald-300 shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Paste URL
            </button>
            <button
              type="button"
              onClick={() => setMode("text")}
              className={`rounded-md px-4 py-2 text-sm font-medium transition ${
                mode === "text"
                  ? "bg-cyan-500/20 text-cyan-300 shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Paste Article Text
            </button>
          </div>

          <div className="space-y-4">
            {mode === "text" && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                <Input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Article Title (Optional but recommended)..."
                  className="h-11 border-zinc-700 bg-zinc-900 text-zinc-100 placeholder:text-zinc-500"
                />
              </div>
            )}

            {mode === "url" ? (
              <Input
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Paste news URL here (e.g., https://...)"
                className="h-12 border-zinc-700 bg-zinc-900 text-zinc-100 placeholder:text-zinc-500 transition-all focus:border-emerald-500/50"
              />
            ) : (
              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Paste the full content of the article here. Manual entry bypasses scraper blocks."
                className="min-h-48 w-full rounded-md border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none ring-0 transition-all focus:border-cyan-500/50"
              />
            )}
          </div>

          <Button
            onClick={startAnalysis}
            disabled={!content.trim()}
            className={`h-11 w-full font-semibold text-black transition-all hover:scale-[1.01] active:scale-[0.99] sm:w-auto ${
              mode === "url" ? "bg-emerald-500 hover:bg-emerald-400" : "bg-cyan-500 hover:bg-cyan-400"
            }`}
          >
            Start Verification
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </CardContent>
      </Card>
    </section>
  );
}
