"use client";

import { useState, useEffect } from "react";
import { 
  ArrowRight, 
  Sparkles, 
  Loader2, 
  RefreshCcw, 
  ShieldCheck, 
  AlertCircle,
  ExternalLink,
  Info
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { BackgroundPaths } from "@/components/ui/background-paths";
import { analysisApi } from "@/services/api";

// Results Components
import { TrustGauge } from "@/components/analysis/TrustGauge";
import { ClickbaitMeter } from "@/components/analysis/ClickbaitMeter";
import { DomainReputationBadge } from "@/components/analysis/DomainReputationBadge";
import { SourceTrustCard } from "@/components/analysis/SourceTrustCard";
import { LinkQualityCard } from "@/components/analysis/LinkQualityCard";
import { Flashcard } from "@/components/analysis/Flashcard";
import { Quiz } from "@/components/analysis/Quiz";

/**
 * Loading messages for the RAG-enhanced analysis pipeline
 */
const LOADING_MESSAGES = [
  "Extracting article text...",
  "Cross-referencing historical fact-checks...",
  "Generating learning modules...",
  "Finalizing credibility assessment..."
];

export default function HomePage() {
  const [mode, setMode] = useState<"url" | "text">("url");
  const [content, setContent] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [analysisData, setAnalysisData] = useState<any>(null);
  const [messageIndex, setMessageIndex] = useState(0);

  // Cycle loading messages during analysis
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLoading) {
      interval = setInterval(() => {
        setMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
      }, 2500);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  /**
   * Triggers the analysis pipeline via the backend API
   */
  const handleAnalyze = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!content.trim() || content.trim().length < 10) {
      setError("Please provide a valid URL or at least 10 characters of text.");
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setAnalysisData(null);
    setMessageIndex(0);

    try {
      const payload = mode === "url" ? { url: content.trim() } : { text: content.trim() };
      const response = await analysisApi.analyze(payload);
      
      if (response.success) {
        setAnalysisData(response.data);
        // Smooth scroll to top of results
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        throw new Error(response.error || "Analysis failed. The service might be temporarily unavailable.");
      }
    } catch (err: any) {
      setError(err.message || "Failed to analyze. Please check your network connection or the URL provided.");
      console.error("API Call Error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Resets the application state for a new analysis
   */
  const resetAnalysis = () => {
    setAnalysisData(null);
    setContent("");
    setError(null);
  };

  // --- VIEW RENDERER 1: LOADING STATE ---
  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 p-6 text-center">
        <div className="relative mb-12 flex h-32 w-32 items-center justify-center">
          <div className="absolute inset-0 animate-ping rounded-full bg-emerald-500/10" />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/5 backdrop-blur-sm">
            <Loader2 className="h-10 w-10 animate-spin text-emerald-500" />
          </div>
        </div>
        <h2 className="mb-3 text-2xl font-bold tracking-tight text-porcelain animate-pulse">
          {LOADING_MESSAGES[messageIndex]}
        </h2>
        <p className="max-w-md text-sm text-zinc-500">
          Our RAG pipeline is actively searching historical databases and computing credibility signals. 
          This may take up to 30 seconds for complex articles.
        </p>
      </div>
    );
  }

  // --- VIEW RENDERER 2: RESULTS DASHBOARD ---
  if (analysisData) {
    return (
      <main className="min-h-screen bg-zinc-950 px-4 py-8 md:px-8 md:py-12">
        <div className="mx-auto max-w-7xl animate-in fade-in slide-in-from-bottom-4 duration-700">
          {/* Header & Reset Action */}
          <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-800 pb-8">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 shadow-inner">
                <ShieldCheck className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Trending News Report</h1>
                <div className="flex items-center gap-2 text-xs text-zinc-500 font-mono uppercase tracking-widest mt-0.5">
                   <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                   Verification Complete
                </div>
              </div>
            </div>
            <Button 
              variant="outline" 
              onClick={resetAnalysis} 
              className="border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:bg-zinc-800 hover:text-white transition-all active:scale-95"
            >
              <RefreshCcw className="mr-2 h-4 w-4" />
              Verify New Trending News
            </Button>
          </div>

          <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
            <div className="space-y-8">
              {/* Primary Metrics: Score & Summary */}
              <div className="grid gap-8 md:grid-cols-[300px_1fr]">
                <Card className="border-zinc-800 bg-zinc-900/40 p-8 flex flex-col items-center justify-center backdrop-blur-sm">
                  <h3 className="mb-6 text-xs font-bold uppercase tracking-widest text-zinc-500">Credibility Score</h3>
                  <TrustGauge score={analysisData.credibilityScore} />
                </Card>
                <Card className="border-zinc-800 bg-zinc-900/40 p-8 flex flex-col backdrop-blur-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-emerald-400">Executive Summary</h3>
                    <Info className="h-4 w-4 text-zinc-600" />
                  </div>
                  <p className="text-zinc-300 leading-relaxed text-lg font-light">
                    {analysisData.newsSummary}
                  </p>
                </Card>
              </div>

              {/* Bias & Sensation Meters */}
              <div className="grid gap-8 md:grid-cols-2">
                <Card className="border-zinc-800 bg-zinc-900/40 p-8 backdrop-blur-sm">
                  <h3 className="mb-6 text-xs font-bold uppercase tracking-widest text-zinc-500">Perspective & Bias</h3>
                  <div className="mb-6 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${
                        analysisData.biasLeaning === 'Left' ? 'bg-blue-500' :
                        analysisData.biasLeaning === 'Right' ? 'bg-red-500' : 'bg-zinc-400'
                      }`} />
                      <span className="text-xl font-bold text-zinc-100">{analysisData.biasLeaning || "Neutral"}</span>
                    </div>
                    <span className="text-xs font-medium text-zinc-400 bg-zinc-800 px-2 py-1 rounded">Tone: {analysisData.emotionalTone}</span>
                  </div>
                  <p className="text-sm italic text-zinc-400 leading-relaxed border-l-2 border-zinc-800 pl-4 py-1">
                    "{analysisData.biasReasoning}"
                  </p>
                </Card>
                <ClickbaitMeter score={analysisData.clickbaitScore} reasoning={analysisData.clickbaitReasoning} />
              </div>

              {/* Fact Check Details (Verified Claims) */}
              <Card className="border-zinc-800 bg-zinc-900/40 overflow-hidden backdrop-blur-sm">
                <CardHeader className="border-b border-zinc-800 bg-zinc-900/20 px-8 py-5">
                  <CardTitle className="text-sm font-bold uppercase tracking-widest text-zinc-400">Claims Verified via Database</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y divide-zinc-800/60">
                    {analysisData.extractedClaims && analysisData.extractedClaims.length > 0 ? (
                      analysisData.extractedClaims.map((claim: any, idx: number) => (
                        <div key={idx} className="p-8 transition-colors hover:bg-zinc-800/10">
                          <div className="mb-3 flex items-center justify-between">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-tighter ${
                               claim.verdict.toLowerCase().includes('false') || claim.verdict.toLowerCase().includes('pants') ? 'bg-red-500/15 text-red-400 border border-red-500/20' :
                               claim.verdict.toLowerCase().includes('true') ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' : 
                               'bg-zinc-800 text-zinc-400 border border-zinc-700'
                            }`}>
                              {claim.verdict}
                            </span>
                          </div>
                          <p className="text-zinc-200 text-base font-normal">"{claim.claim}"</p>
                          {claim.sourceUrl && (
                            <a 
                              href={claim.sourceUrl} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="group mt-4 inline-flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span className="underline underline-offset-4 decoration-blue-400/30 group-hover:decoration-blue-300">
                                View Verification via {claim.publisher || "Reference Source"}
                              </span>
                            </a>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="p-8 text-center text-zinc-500">No specific claims extracted for verification.</div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Educational Content Section */}
              <div className="pt-16 border-t border-zinc-800/60">
                <h2 className="mb-10 text-3xl font-bold flex items-center gap-3">
                  <span className="text-emerald-500">🎓</span> 
                  <span className="text-zinc-100">Learning Center</span>
                </h2>
                
                {/* Active Recall: Flashcards */}
                {analysisData.flashcards && analysisData.flashcards.length > 0 && (
                  <div className="mb-16">
                    <div className="mb-8 border-b border-zinc-800 pb-4">
                      <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-zinc-500">Concept Mastery: Flashcards</h3>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {analysisData.flashcards.map((f: any, i: number) => (
                        <div key={i} className="min-h-[220px]">
                           <Flashcard question={f.question} answer={f.answer} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Comprehension: Quiz */}
                {analysisData.quiz && analysisData.quiz.length > 0 && (
                  <div className="pb-12">
                     <Quiz quiz={analysisData.quiz} />
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar Signal Metrics */}
            <aside className="space-y-8">
              <DomainReputationBadge domainAge={analysisData.domainAge} isFlagged={analysisData.isSafeBrowsingFlagged} />
              <SourceTrustCard 
                score={analysisData.sourceTrustScore} 
                domainAnalysis={analysisData.domainAnalysis} 
                author={analysisData.author}
                publishDate={analysisData.publishDate}
              />
              {analysisData.linkQuality && (
                <LinkQualityCard quality={analysisData.linkQuality} links={analysisData.outboundLinks || []} />
              )}
              
              {/* Context Breakdown Card */}
              <Card className="border-zinc-800 bg-zinc-900/40 p-8 backdrop-blur-sm">
                <h3 className="mb-6 text-xs font-bold uppercase tracking-widest text-zinc-500">Linguistic Quality</h3>
                <div className="mb-4">
                  <div className="flex justify-between text-xs mb-2">
                    <span className="text-zinc-400">Grammar & Syntax</span>
                    <span className="text-emerald-400 font-bold">{analysisData.grammarScore}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full transition-all duration-1000" style={{ width: `${analysisData.grammarScore}%` }} />
                  </div>
                </div>
                <p className="text-sm text-zinc-400">{analysisData.grammarFeedback}</p>
              </Card>
            </aside>
          </div>
        </div>
      </main>
    );
  }

  // --- VIEW RENDERER 3: INITIAL LANDING STATE ---
  return (
    <BackgroundPaths title="TruthLens">
      <div className="w-full max-w-4xl mx-auto relative z-20 text-left">
        <div className="mb-10 space-y-5">
          <p className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.25em] text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.1)]">
            <Sparkles className="h-3.5 w-3.5" />
            Empowering Media Literacy
          </p>
          <p className="max-w-3xl text-zinc-400 text-lg md:text-xl font-light leading-relaxed">
            Uncover the anatomy of misinformation. Paste a URL or article text to generate 
            grounded credibility scores, detect political bias, and extract verified claims in seconds.
          </p>
        </div>

        <Card className="border-zinc-800 bg-zinc-950/80 backdrop-blur-md shadow-2xl">
          <CardContent className="space-y-6 pt-8">
            {/* Input Mode Selector */}
            <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900/80 p-1.5 shadow-inner">
              <button
                type="button"
                onClick={() => setMode("url")}
                className={`rounded-lg px-6 py-2.5 text-xs font-bold tracking-widest transition-all duration-300 ${
                  mode === "url"
                    ? "bg-emerald-500/20 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.1)]"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                HTTPS URL
              </button>
              <button
                type="button"
                onClick={() => setMode("text")}
                className={`rounded-lg px-6 py-2.5 text-xs font-bold tracking-widest transition-all duration-300 ${
                  mode === "text"
                    ? "bg-cyan-500/20 text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.1)]"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                TEXT BLOCK
              </button>
            </div>

            {/* Analysis Form */}
            <form onSubmit={handleAnalyze} className="space-y-5">
              {mode === "url" ? (
                <div className="group relative">
                  <Input
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    placeholder="Analyze article URL (e.g., news.google.com/articles/...)"
                    className="h-14 border-zinc-700 bg-zinc-900/50 text-porcelain placeholder:text-zinc-600 focus:border-emerald-500/50 focus:ring-emerald-500/10 transition-all rounded-xl pl-5"
                  />
                  <div className="absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent scale-x-0 group-focus-within:scale-x-100 transition-transform duration-500" />
                </div>
              ) : (
                <textarea
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder="Paste multi-sentence news text or a specific claim for verification..."
                  className="min-h-48 w-full rounded-xl border border-zinc-700 bg-zinc-900/50 px-5 py-4 text-sm text-porcelain placeholder:text-zinc-600 outline-none ring-0 transition-all focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/5"
                />
              )}

              {/* Inline Error Message */}
              {error && (
                <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-300 animate-in fade-in zoom-in-95">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  {error}
                </div>
              )}

              <Button
                type="submit"
                disabled={!content.trim() || isLoading}
                className="h-12 w-full bg-emerald-500 font-bold tracking-widest text-black hover:bg-emerald-400 sm:w-auto px-8 rounded-xl transition-all hover:shadow-[0_0_25px_rgba(16,185,129,0.3)] disabled:opacity-50"
              >
                Run Credibility Lab
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </BackgroundPaths>
  );
}
