"use client";

import { useMemo, useState } from "react";
import { Brain, CheckCircle2, Loader2, RefreshCcw, XCircle } from "lucide-react";
import { learnApi, toApiError } from "@/services/api";
import type {
  AnalyzeApiResponse,
  AnalyzeInputType,
  LearningGenerateResponse,
} from "@/types/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface LearningModuleProps {
  analysis: AnalyzeApiResponse;
  sourceContent: string;
  sourceType: AnalyzeInputType;
  recordId?: string;
}

type TabKey = "quiz" | "flashcards";

function buildLearningSourceText(
  analysis: AnalyzeApiResponse,
  sourceContent: string,
  sourceType: AnalyzeInputType
): { articleText: string; articleUrl?: string } {
  const factClaims = analysis.fact_check_results
    .slice(0, 5)
    .map((item) => `Claim: ${item.claim} | Verdict: ${item.verdict}`)
    .join("\n");

  const xaiSentences = (analysis.ml_analysis.explainability?.flagged_sentences ?? [])
    .slice(0, 4)
    .map((item) => `"${item.text}" (reason: ${item.reason})`)
    .join("\n");

  if (sourceType === "text") {
    return {
      articleText: sourceContent,
    };
  }

  return {
    articleUrl: sourceContent,
    articleText: `
URL: ${sourceContent}
Fact-check evidence:
${factClaims || "No direct claim matches."}
XAI cues:
${xaiSentences || "None"}
`.trim(),
  };
}

export function LearningModule({
  analysis,
  sourceContent,
  sourceType,
  recordId,
}: LearningModuleProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("quiz");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [learningPack, setLearningPack] = useState<LearningGenerateResponse | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});

  const score = useMemo(() => {
    if (!learningPack) {
      return null;
    }
    const total = learningPack.quiz_questions.length;
    const correct = learningPack.quiz_questions.reduce((sum, question) => {
      const selected = selectedAnswers[question.id];
      return sum + (selected === question.correct_option_key ? 1 : 0);
    }, 0);
    return { correct, total };
  }, [learningPack, selectedAnswers]);

  const generatePack = async () => {
    setLoading(true);
    setError(null);
    try {
      const { articleText, articleUrl } = buildLearningSourceText(
        analysis,
        sourceContent,
        sourceType
      );

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { meta: _meta, ...analysisPayload } = analysis;
      const response = await learnApi.generate({
        article_text: articleText,
        article_url: articleUrl,
        analysis: analysisPayload,
        recordId,
      } as any);

      setLearningPack(response);
      setSelectedAnswers({});
      setFlippedCards({});
    } catch (error) {
      const apiError = toApiError(error);
      setError(apiError.message);
    } finally {
      setLoading(false);
    }
  };

  const selectAnswer = (questionId: string, optionKey: string) => {
    setSelectedAnswers((current) => {
      if (current[questionId]) {
        return current;
      }
      return { ...current, [questionId]: optionKey };
    });
  };

  const toggleFlip = (cardId: string) => {
    setFlippedCards((current) => ({ ...current, [cardId]: !current[cardId] }));
  };

  return (
    <Card className="border-zinc-800 bg-zinc-950/80">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-zinc-100">
            <Brain className="h-5 w-5 text-cyan-300" />
            Learning & Knowledge Tools
          </CardTitle>
          <p className="mt-1 text-sm text-zinc-400">
            Reinforce truth with active recall quizzes and flashcards.
          </p>
        </div>
        <Button
          type="button"
          onClick={generatePack}
          disabled={loading}
          className="bg-cyan-500 text-black hover:bg-cyan-400"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <RefreshCcw className="mr-2 h-4 w-4" />
              Generate Learning Pack
            </>
          )}
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <p className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        {!learningPack && !loading && (
          <p className="text-sm text-zinc-500">
            Generate content to get 3 AI-crafted quiz questions and 3 flashcards.
          </p>
        )}

        {learningPack && (
          <>
            <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-1">
              <button
                type="button"
                onClick={() => setActiveTab("quiz")}
                className={`rounded-md px-3 py-2 text-sm font-medium transition ${
                  activeTab === "quiz"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Take Quiz
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("flashcards")}
                className={`rounded-md px-3 py-2 text-sm font-medium transition ${
                  activeTab === "flashcards"
                    ? "bg-cyan-500/20 text-cyan-300"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Flashcards
              </button>
            </div>

            {activeTab === "quiz" && (
              <div className="space-y-4">
                {score && (
                  <p className="text-sm text-zinc-400">
                    Score:{" "}
                    <span className="font-semibold text-zinc-200">
                      {score.correct}/{score.total}
                    </span>
                  </p>
                )}
                {learningPack.quiz_questions.map((question) => {
                  const selected = selectedAnswers[question.id];
                  const isAnswered = !!selected;
                  return (
                    <article
                      key={question.id}
                      className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-4"
                    >
                      <p className="mb-3 text-sm font-medium text-zinc-100">
                        {question.question}
                      </p>
                      <div className="space-y-2">
                        {question.options.map((option) => {
                          const isCorrect = option.key === question.correct_option_key;
                          const isSelected = selected === option.key;

                          const toneClass = isAnswered
                            ? isCorrect
                              ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-200"
                              : isSelected
                                ? "border-red-500/60 bg-red-500/10 text-red-200"
                                : "border-zinc-700 bg-zinc-900 text-zinc-300"
                            : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-cyan-400/50";

                          return (
                            <button
                              key={option.key}
                              type="button"
                              onClick={() => selectAnswer(question.id, option.key)}
                              className={`w-full rounded-md border px-3 py-2 text-left text-sm transition ${toneClass}`}
                              disabled={isAnswered}
                            >
                              <span className="mr-2 font-semibold">{option.key}.</span>
                              {option.text}
                            </button>
                          );
                        })}
                      </div>

                      {isAnswered && (
                        <div className="mt-3 rounded-md border border-zinc-700 bg-zinc-950/80 px-3 py-2 text-sm text-zinc-300">
                          <p className="mb-1 flex items-center gap-2">
                            {selected === question.correct_option_key ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                            ) : (
                              <XCircle className="h-4 w-4 text-red-300" />
                            )}
                            {selected === question.correct_option_key ? "Correct" : "Not quite"}
                          </p>
                          <p>{question.explanation}</p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            {activeTab === "flashcards" && (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {learningPack.flashcards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => toggleFlip(card.id)}
                    className="h-52 rounded-xl border border-zinc-800 bg-transparent text-left [perspective:1200px]"
                  >
                    <div
                      className={`relative h-full w-full rounded-xl transition-transform duration-500 [transform-style:preserve-3d] ${
                        flippedCards[card.id] ? "[transform:rotateY(180deg)]" : ""
                      }`}
                    >
                      <div className="absolute inset-0 rounded-xl border border-zinc-800 bg-zinc-900/80 p-4 [backface-visibility:hidden]">
                        <p className="mb-2 text-xs uppercase tracking-[0.16em] text-cyan-300">
                          Front
                        </p>
                        <p className="text-sm font-medium text-zinc-100">{card.front}</p>
                        <p className="mt-4 text-xs text-zinc-500">Tap to flip</p>
                      </div>

                      <div className="absolute inset-0 rounded-xl border border-zinc-800 bg-zinc-950/90 p-4 [transform:rotateY(180deg)] [backface-visibility:hidden]">
                        <p className="mb-2 text-xs uppercase tracking-[0.16em] text-emerald-300">
                          Back
                        </p>
                        <p className="text-sm text-zinc-200">{card.back}</p>
                        <p className="mt-4 text-xs text-zinc-500">Tap to flip back</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
