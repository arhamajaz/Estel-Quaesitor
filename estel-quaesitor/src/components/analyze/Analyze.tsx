"use client";

import { useState, useRef } from "react";
import { Loader2, Search } from "lucide-react";
import { analysisApi } from "@/services/api";
import { useSession } from "next-auth/react";
import { HistoryList } from "@/components/history/HistoryList";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrustGauge } from "@/components/analysis/TrustGauge";
import { Flashcard } from "@/components/analysis/Flashcard";
import { Quiz } from "@/components/analysis/Quiz";
import { ClickbaitMeter } from "@/components/analysis/ClickbaitMeter";
import { SourceTrustCard } from "@/components/analysis/SourceTrustCard";
import { DomainReputationBadge } from "@/components/analysis/DomainReputationBadge";
import { LinkQualityCard } from "@/components/analysis/LinkQualityCard";
import { TrendingFeed } from "@/components/home/TrendingFeed";

export function Analyze() {
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";
  
  const [content, setContent] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [result, setResult] = useState<any>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const canSubmit = content.trim().length >= 10;

  const submitAnalysis = async () => {
    if (!canSubmit) return;

    // Abort previous request if it's still pending
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new controller for this request
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setError(null);
    setResult(null);
    setIsLoading(true);

    try {
      const payload = content.trim().startsWith("http") ? { url: content.trim() } : { text: content.trim() };
      const response = await analysisApi.analyze(payload, controller.signal);
      if (response) {
        setResult(response.data);
      }
    } catch (err: unknown) {
      // Do not show error if it was intentionally aborted
      if (err instanceof Error && err.name === "CanceledError") return;
      
      if (err instanceof Error) setError(err.message || "Failed to analyze.");
      else setError("Failed to analyze.");
    } finally {
      // Clear the ref only if it's the same controller that finished
      if (abortControllerRef.current === controller) {
        setIsLoading(false);
        abortControllerRef.current = null;
      }
    }
  };

  const handleSelectTrending = (url: string) => {
    setContent(url);
    // Smooth scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // Small delay to ensure state update is reflected visually before potential auto-trigger (optional)
    setTimeout(() => {
      // We don't auto-trigger to give user a chance to see the URL is in the box
    }, 100);
  };

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 md:px-8 md:py-12">
      <div className="mb-8 space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-100 md:text-4xl">
          Trending News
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

      {/* NEW: Trending News Feed - Shown when not loading and no result yet */}
      {!isLoading && !result && (
        <TrendingFeed onSelectArticle={handleSelectTrending} />
      )}

      {isLoading && (
        <div className="h-44 w-full animate-pulse rounded-xl bg-zinc-900" />
      )}

      {result && !isLoading && (
        <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            {/* New: Clickbait & Sensationalism Detection */}
            {result.clickbaitScore !== undefined && (
              <ClickbaitMeter 
                score={result.clickbaitScore} 
                reasoning={result.clickbaitReasoning} 
              />
            )}

            {/* New: Domain Reputation Badge */}
            {(result.domainAge || result.isSafeBrowsingFlagged) && (
              <DomainReputationBadge 
                domainAge={result.domainAge} 
                isFlagged={result.isSafeBrowsingFlagged} 
              />
            )}

            {/* New: Informative Summary */}
            {result.newsSummary && (
              <Card className="border-zinc-800 bg-zinc-950/80">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold uppercase tracking-wider text-emerald-500/80">
                    Executive Summary
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-zinc-300 leading-relaxed">
                    {result.newsSummary}
                  </p>
                </CardContent>
              </Card>
            )}

            <Card className="border-zinc-800 bg-zinc-950/80">
              <CardHeader>
                <CardTitle className="text-zinc-100">Trust Score</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-6 md:grid-cols-[260px_1fr]">
                <TrustGauge score={result.credibilityScore} className="mx-auto" />
                  <div className="space-y-4">
                    <div>
                      <p className="text-lg font-medium text-emerald-300">
                        AI Credibility Assessment
                      </p>
                      <p className="text-sm text-zinc-400">
                        Bias Overview: {result.biasDetection}
                      </p>
                      <p className="text-sm text-zinc-400">
                        Tone: {result.emotionalTone}
                      </p>
                    </div>

                    {/* New: Political Bias Detection */}
                    {result.biasLeaning && (
                      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
                        <div className="mb-3 flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                            Political Bias
                          </span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${
                            result.biasLeaning === 'Left' ? 'bg-blue-600' :
                            result.biasLeaning === 'Right' ? 'bg-red-600' : 'bg-zinc-600'
                          }`}>
                            {result.biasLeaning.toUpperCase()}
                          </span>
                        </div>
                        
                        {/* Bias Spectrum Bar */}
                        <div className="relative mb-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                          <div className="flex h-full w-full">
                            <div className="h-full flex-1 bg-blue-600/30" />
                            <div className="h-full flex-1 bg-zinc-600/30" />
                            <div className="h-full flex-1 bg-red-600/30" />
                          </div>
                          {/* Indicator Marker */}
                          <div className={`absolute top-0 h-full w-4 -translate-x-1/2 rounded-full border border-white shadow-lg shadow-black/50 ${
                            result.biasLeaning === 'Left' ? 'left-[16.6%]' :
                            result.biasLeaning === 'Right' ? 'left-[83.3%]' : 'left-[50%]'
                          } border-2 border-white bg-white`} />
                        </div>
                        
                        <p className="text-xs italic leading-relaxed text-zinc-300">
                          "{result.biasReasoning}"
                        </p>
                      </div>
                    )}

                    {/* New: Grammar & Quality Check */}
                    {result.grammarScore !== undefined && (
                      <div className="flex items-center gap-4 rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
                        <div className="relative flex h-12 w-12 items-center justify-center">
                          <svg className="h-full w-full" viewBox="0 0 36 36">
                            <path
                              className="stroke-zinc-800"
                              strokeWidth="3"
                              fill="none"
                              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            />
                            <path
                              className="stroke-emerald-400"
                              strokeWidth="3"
                              strokeDasharray={`${result.grammarScore}, 100`}
                              strokeLinecap="round"
                              fill="none"
                              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            />
                          </svg>
                          <span className="absolute text-[10px] font-bold text-emerald-400">
                            {result.grammarScore}%
                          </span>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-zinc-200">Writing Quality</p>
                          <p className="text-[11px] text-zinc-400">{result.grammarFeedback}</p>
                        </div>
                      </div>
                    )}

                    {/* New: Source & Author Trust Card */}
                    {result.sourceTrustScore !== undefined && (
                      <SourceTrustCard 
                        score={result.sourceTrustScore}
                        domainAnalysis={result.domainAnalysis}
                        author={result.author}
                        publishDate={result.publishDate}
                      />
                    )}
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

              {/* New: Link & Reference Quality */}
              {result.linkQuality && (
                <LinkQualityCard 
                  quality={result.linkQuality}
                  links={result.outboundLinks || []}
                />
              )}
            </div>

            {/* New: Interactive Revision Flashcards - REFINED LAYOUT */}
            {result.flashcards && result.flashcards.length > 0 && (
              <div className="mt-16 pb-20 border-t border-zinc-800/60 pt-12">
                <div className="mb-8 flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-bold text-emerald-400 flex items-center gap-2">
                       🎓 Learning Aide: Revision Flashcards
                    </h3>
                    <p className="mt-1 text-sm text-zinc-500">
                      Test your comprehension of the key facts analyzed above.
                    </p>
                  </div>
                  <span className="hidden sm:block text-xs text-zinc-500 italic bg-zinc-900 px-3 py-1 rounded-full border border-zinc-800">
                    Click cards to flip
                  </span>
                </div>
                
                {/* Fixed Grid Layout */}
                <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                  {result.flashcards.map((card: { question: string; answer: string }, idx: number) => (
                    <div key={idx} className="min-h-[260px] w-full">
                      <Flashcard question={card.question} answer={card.answer} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* New: Interactive Comprehension Quiz */}
            {result.quiz && result.quiz.length > 0 && (
              <div className="mt-16 pb-20 border-t border-zinc-800/60 pt-12">
                <Quiz quiz={result.quiz} />
              </div>
            )}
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
