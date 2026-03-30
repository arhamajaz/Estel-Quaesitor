"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Search } from "lucide-react";
import { analysisApi, toApiError } from "@/services/api";
import type { AnalyzeApiResponse, AnalyzeInputType, FactCheckVerdict } from "@/types/api";
import { useAuth } from "@/contexts/AuthContext";
import { TrustGauge } from "@/components/analysis/TrustGauge";
import { HistoryList } from "@/components/history/HistoryList";
import { LearningModule } from "@/components/learning/LearningModule";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const DRAFT_STORAGE_KEY = "truthlens:draft_analyze";

function verdictBadgeClass(verdict: FactCheckVerdict): string {
  switch (verdict) {
    case "true":
      return "bg-emerald-500/10 text-emerald-300 border-emerald-500/30";
    case "false":
      return "bg-red-500/10 text-red-300 border-red-500/30";
    case "mixed":
      return "bg-amber-500/10 text-amber-300 border-amber-500/30";
    default:
      return "bg-zinc-700/30 text-zinc-300 border-zinc-600/40";
  }
}

function scoreTone(score: number): string {
  if (score <= 30) {
    return "text-red-300";
  }
  if (score <= 70) {
    return "text-amber-300";
  }
  return "text-emerald-300";
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function HighlightedSentence({
  text,
  triggerWords,
}: {
  text: string;
  triggerWords: string[];
}) {
  const words = triggerWords.filter((word) => word.trim().length > 0);
  if (words.length === 0) {
    return <span>{text}</span>;
  }

  const regex = new RegExp(`(${words.map((word) => escapeRegExp(word)).join("|")})`, "gi");
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, index) => {
        const isTrigger = words.some((word) => word.toLowerCase() === part.toLowerCase());
        if (!isTrigger) {
          return <span key={`${part}-${index}`}>{part}</span>;
        }
        return (
          <mark
            key={`${part}-${index}`}
            className="rounded-sm bg-red-500/25 px-1 text-red-200"
          >
            {part}
          </mark>
        );
      })}
    </>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-48 animate-pulse rounded bg-zinc-800" />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-72 animate-pulse rounded-xl bg-zinc-900" />
        <div className="h-72 animate-pulse rounded-xl bg-zinc-900 lg:col-span-2" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-44 animate-pulse rounded-xl bg-zinc-900" />
        <div className="h-44 animate-pulse rounded-xl bg-zinc-900" />
      </div>
    </div>
  );
}

export function Analyze() {
  const { isAuthenticated } = useAuth();
  const [mode, setMode] = useState<AnalyzeInputType>("url");
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeApiResponse | null>(null);
  const [submittedContent, setSubmittedContent] = useState("");
  const [submittedType, setSubmittedType] = useState<AnalyzeInputType>("url");

  useEffect(() => {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) {
      return;
    }
    try {
      const parsed = JSON.parse(raw) as { type?: AnalyzeInputType; content?: string; title?: string };
      if (parsed.type === "url" || parsed.type === "text") {
        setMode(parsed.type);
      }
      if (typeof parsed.content === "string") {
        setContent(parsed.content);
      }
      if (typeof parsed.title === "string") {
        setTitle(parsed.title);
      }
    } catch {
      // no-op
    } finally {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    }
  }, []);

  const canSubmit = useMemo(() => {
    if (mode === "url") {
      return content.trim().length > 8;
    }
    return content.trim().length >= 30;
  }, [mode, content]);

  const submitAnalysis = async () => {
    if (!canSubmit) {
      return;
    }
    setError(null);
    setResult(null);
    setIsLoading(true);

    try {
      const payload = {
        type: mode,
        content: content.trim(),
        title: title.trim() || undefined,
      };
      setSubmittedType(payload.type);
      setSubmittedContent(payload.content);
      const response = await analysisApi.analyze(payload);
      setResult(response);
    } catch (error) {
      const apiError = toApiError(error);
      setError(apiError.message);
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
          Paste a news URL or article text and TruthLens will combine ML inference, fact-checking,
          and domain OSINT to produce an explainable trust score.
        </p>
      </div>

      <Card className="mb-8 border-zinc-800 bg-zinc-950/80">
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
                placeholder="https://example.com/article"
                className="h-12 border-zinc-700 bg-zinc-900 text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/50"
              />
            ) : (
              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Paste article text (minimum 30 characters)"
                className="min-h-48 w-full rounded-md border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none ring-0 transition focus:border-cyan-500/50"
              />
            )}
          </div>

          <Button
            onClick={submitAnalysis}
            disabled={!canSubmit || isLoading}
            className={`h-11 w-full font-semibold text-black transition-all hover:scale-[1.01] active:scale-[0.99] sm:w-auto ${
              mode === "url" ? "bg-emerald-500 hover:bg-emerald-400" : "bg-cyan-500 hover:bg-cyan-400"
            }`}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Search className="mr-2 h-4 w-4" />
                {mode === "url" ? "Analyze URL" : "Verify Content"}
              </>
            )}
          </Button>

          {error && (
            <p className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300 animate-in shake duration-300">
              {error}
            </p>
          )}
        </CardContent>
      </Card>

      {isLoading && <LoadingSkeleton />}

      {result && !isLoading && (
        <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            <Card className="border-zinc-800 bg-zinc-950/80">
              <CardHeader>
                <CardTitle className="text-zinc-100">Trust Score</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-6 md:grid-cols-[260px_1fr]">
                <TrustGauge score={result.final_trust_score} className="mx-auto" />
                <div className="space-y-3">
                  <p className={`text-lg font-medium ${scoreTone(result.final_trust_score)}`}>
                    {result.trust_score_explanation.category}
                  </p>
                  <p className="text-sm text-zinc-400">
                    ML confidence: {(result.ml_analysis.confidence * 100).toFixed(0)}% | Fake news
                    probability: {(result.ml_analysis.fake_news_probability * 100).toFixed(0)}% |
                    Clickbait: {(result.ml_analysis.clickbait_score * 100).toFixed(0)}%
                  </p>
                  <div className="grid gap-2 text-sm text-zinc-300 sm:grid-cols-3">
                    <p>Fact-check: {result.trust_score_explanation.breakdown.contributions.factCheck.toFixed(1)}</p>
                    <p>ML: {result.trust_score_explanation.breakdown.contributions.ai.toFixed(1)}</p>
                    <p>Domain: {result.trust_score_explanation.breakdown.contributions.domain.toFixed(1)}</p>
                  </div>
                  {result.trust_score_explanation.deductions.length > 0 && (
                    <ul className="space-y-2 text-sm text-zinc-400">
                      {result.trust_score_explanation.deductions.map((deduction) => (
                        <li key={deduction} className="flex items-start gap-2">
                          <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-300" />
                          <span>{deduction}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-zinc-800 bg-zinc-950/80">
              <CardHeader>
                <CardTitle className="text-zinc-100">Explainable AI Highlights</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {(result.ml_analysis.explainability?.flagged_sentences ?? []).length === 0 ? (
                  <p className="text-sm text-zinc-500">
                    No high-risk sentences were flagged by the AI engine.
                  </p>
                ) : (
                  result.ml_analysis.explainability?.flagged_sentences.map((sentence, index) => (
                    <article
                      key={`${sentence.text}-${index}`}
                      className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-4"
                    >
                      <p className="mb-2 text-sm leading-6 text-zinc-200">
                        <HighlightedSentence
                          text={sentence.text}
                          triggerWords={result.ml_analysis.explainability?.trigger_words ?? []}
                        />
                      </p>
                      <div className="flex flex-wrap gap-2 text-xs">
                        <span className="rounded-full bg-zinc-800 px-2 py-1 text-zinc-300">
                          Reason: {sentence.reason}
                        </span>
                        <span className="rounded-full bg-red-500/15 px-2 py-1 text-red-300">
                          Fake {(sentence.fake_probability * 100).toFixed(0)}%
                        </span>
                        <span className="rounded-full bg-amber-500/15 px-2 py-1 text-amber-300">
                          Bias {(sentence.bias_probability * 100).toFixed(0)}%
                        </span>
                      </div>
                    </article>
                  ))
                )}
              </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-2">
              <Card className="border-zinc-800 bg-zinc-950/80">
                <CardHeader>
                  <CardTitle className="text-zinc-100">Fact-Check Results</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {result.fact_check_results.length === 0 && (
                    <p className="text-sm text-zinc-500">No matching claims found.</p>
                  )}
                  {result.fact_check_results.map((item, index) => (
                    <article
                      key={`${item.claim}-${index}`}
                      className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-3"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-xs font-medium ${verdictBadgeClass(
                            item.verdict
                          )}`}
                        >
                          {item.verdict.toUpperCase()}
                        </span>
                        <span className="text-xs text-zinc-500">
                          {(item.confidence * 100).toFixed(0)}% confidence
                        </span>
                      </div>
                      <p className="text-sm text-zinc-300">{item.claim}</p>
                    </article>
                  ))}
                </CardContent>
              </Card>

              <Card className="border-zinc-800 bg-zinc-950/80">
                <CardHeader>
                  <CardTitle className="text-zinc-100">Domain OSINT Signals</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <p className="text-zinc-300">
                    Domain:{" "}
                    <span className="font-medium text-zinc-100">
                      {result.domain_analysis.domain ?? "N/A"}
                    </span>
                  </p>
                  <p className="text-zinc-300">
                    Reputation score:{" "}
                    <span className={scoreTone(result.domain_analysis.reputation_score)}>
                      {result.domain_analysis.reputation_score}
                    </span>
                  </p>
                  <p className="text-zinc-300">
                    Trust level:{" "}
                    <span className="font-medium capitalize text-zinc-100">
                      {result.domain_analysis.trust_level}
                    </span>
                  </p>
                  <div className="space-y-2">
                    {(result.domain_analysis.domain_flags ?? result.domain_analysis.reasons).map(
                      (flag) => (
                        <p
                          key={flag}
                          className="rounded-md border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-zinc-300"
                        >
                          {flag}
                        </p>
                      )
                    )}
                  </div>
                  {!result.domain_analysis.skipped && result.domain_analysis.ssl_valid && (
                    <p className="flex items-center gap-2 text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      Valid SSL certificate detected
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            <LearningModule
              analysis={result}
              sourceContent={submittedContent || content.trim()}
              sourceType={submittedType}
            />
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
                    Log in to store reports and track your media literacy progress over time.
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
