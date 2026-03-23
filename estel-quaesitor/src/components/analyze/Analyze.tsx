"use client";

import { useState } from "react";
import { Loader2, Search } from "lucide-react";
import { analysisApi } from "@/services/api";
import { useSession } from "next-auth/react";
import { HistoryList } from "@/components/history/HistoryList";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrustGauge } from "@/components/analysis/TrustGauge";

export function Analyze() {
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";
  
  const [content, setContent] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [result, setResult] = useState<any>(null);

  const canSubmit = content.trim().length >= 10;

  const submitAnalysis = async () => {
    if (!canSubmit) return;
    setError(null);
    setResult(null);
    setIsLoading(true);

    try {
      const response = await analysisApi.analyzeText(content.trim());
      setResult(response.data); // Payload from the new API
    } catch (err: unknown) {
      if (err instanceof Error) setError(err.message || "Failed to analyze.");
      else setError("Failed to analyze.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 md:py-12">
      <div className="mb-8 space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-100 md:text-4xl">
          Analyze News Credibility
        </h1>
        <p className="max-w-3xl text-zinc-400">
          Paste an article text to generate an AI credibility score, tone analysis, and external Fact Check verdicts.
        </p>
      </div>

      <Card className="mb-8 border-zinc-800 bg-zinc-950/80">
        <CardContent className="space-y-5 pt-6">
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Paste article text (minimum 10 characters)"
            className="min-h-40 w-full rounded-md border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none ring-0 transition focus:border-emerald-500"
          />

          <Button
            onClick={submitAnalysis}
            disabled={!canSubmit || isLoading}
            className="h-11 w-full bg-emerald-500 font-semibold text-black hover:bg-emerald-400 sm:w-auto"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Search className="mr-2 h-4 w-4" />
                Verify Facts
              </>
            )}
          </Button>

          {error && (
            <p className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}
        </CardContent>
      </Card>

      {isLoading && (
        <div className="h-44 w-full animate-pulse rounded-xl bg-zinc-900" />
      )}

      {result && !isLoading && (
        <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            <Card className="border-zinc-800 bg-zinc-950/80">
              <CardHeader>
                <CardTitle className="text-zinc-100">Trust Score</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-6 md:grid-cols-[260px_1fr]">
                <TrustGauge score={result.credibilityScore} className="mx-auto" />
                <div className="space-y-3">
                  <p className="text-lg font-medium text-emerald-300">
                    AI Credibility Assessment
                  </p>
                  <p className="text-sm text-zinc-400">
                    Bias Detected: {result.biasDetection}
                  </p>
                  <p className="text-sm text-zinc-400">
                    Tone: {result.emotionalTone}
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/80 md:col-span-2">
                <CardHeader>
                  <CardTitle className="text-zinc-100">Fact-Check Results</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {result.extractedClaims.length === 0 && (
                    <p className="text-sm text-zinc-500">No matching claims found.</p>
                  )}
                  {result.extractedClaims.map((item: { verdict: string; claim: string; sourceUrl?: string; publisher?: string }, index: number) => (
                    <article
                      key={index}
                      className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-4"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
                            item.verdict === 'Unverified (No matches found)' || item.verdict === 'Unverified'
                              ? 'bg-zinc-700/30 text-zinc-300 border-zinc-600/40'
                              : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                          }`}
                        >
                          {item.verdict.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-sm text-zinc-300 mb-2">{item.claim}</p>
                      {item.sourceUrl && (
                        <a href={item.sourceUrl} target="_blank" className="text-xs text-blue-400 hover:underline">
                          Verified by {item.publisher}
                        </a>
                      )}
                      {(item.verdict === 'Unverified (No matches found)' || item.verdict === 'Unverified') && (
                        <p className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-amber-500/20 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-500/90">
                          <span>⚠️</span> External verification timed out or unavailable. Relying on AI assessment.
                        </p>
                      )}
                    </article>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>

          <aside className="space-y-6">
            {isAuthenticated ? (
              <HistoryList limit={8} />
            ) : (
              <Card className="border-zinc-800 bg-zinc-950/80">
                <CardHeader>
                  <CardTitle className="text-base text-zinc-100">Save Your Analysis History</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-zinc-400">
                    Log in to store reports and track your media literacy progress.
                  </p>
                </CardContent>
              </Card>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
