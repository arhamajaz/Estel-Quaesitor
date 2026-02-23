"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Search, BookMarked } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CredibilityScore } from "@/components/analysis/CredibilityScore";
import { FactCheckList } from "@/components/analysis/FactCheckList";
import { SourceAnalysis } from "@/components/analysis/SourceAnalysis";
import { BiasMeter } from "@/components/analysis/BiasMeter";
import { SummaryCard } from "@/components/analysis/SummaryCard";
import { DetailedSummaryCard } from "@/components/analysis/DetailedSummaryCard";
import { ContentQualityAnalysis } from "@/components/analysis/ContentQualityAnalysis";
import { analyzeArticle, analyzeText, AnalysisResult } from "@/lib/mock-analysis";
import { useAnalysis } from "@/lib/AnalysisContext";
import { motion } from "framer-motion";

export default function AnalyzePage() {
  const router = useRouter();
  const { setAnalysisResult } = useAnalysis();
  const [activeTab, setActiveTab] = useState<"url" | "text">("url");
  const [url, setUrl] = useState("");
  const [textInput, setTextInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const handleAnalyzeUrl = async () => {
    if (!url) return;
    setIsLoading(true);
    setResult(null);
    try {
      const data = await analyzeArticle(url);
      setResult(data);
      setAnalysisResult(data);
    } catch (error) {
      console.error("Analysis failed", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalyzeText = async () => {
    if (!textInput.trim()) return;
    setIsLoading(true);
    setResult(null);
    try {
      const data = await analyzeText(textInput);
      setResult(data);
      setAnalysisResult(data);
    } catch (error) {
      console.error("Analysis failed", error);
    } finally {
      setIsLoading(false);
    }
  };

  const openFlashcards = () => {
    router.push(`/flashcards`);
  };

  return (
    <div className="container py-8 md:py-12 space-y-8 min-h-screen">
      <div className="flex flex-col items-center text-center space-y-4">
        <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
          Analyze Content
        </h1>
        <p className="max-w-[700px] text-muted-foreground">
          Verify credibility and detect potential bias in news articles and text content.
        </p>

        {/* Tabs */}
        <div className="flex gap-2 mt-6">
          <button
            onClick={() => {
              setActiveTab("url");
              setResult(null);
            }}
            className={`px-6 py-2 rounded-lg font-medium transition-colors ${
              activeTab === "url"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            📎 URL Analysis
          </button>
          <button
            onClick={() => {
              setActiveTab("text");
              setResult(null);
            }}
            className={`px-6 py-2 rounded-lg font-medium transition-colors ${
              activeTab === "text"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            ✏️ Text Analysis
          </button>
        </div>

        {/* URL Analysis Input */}
        {activeTab === "url" && (
          <div className="flex w-full max-w-lg items-center space-x-2">
            <Input
              placeholder="Paste article URL..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={isLoading}
            />
            <Button onClick={handleAnalyzeUrl} disabled={isLoading || !url}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
              Analyze
            </Button>
          </div>
        )}

        {/* Text Analysis Input */}
        {activeTab === "text" && (
          <div className="w-full max-w-2xl space-y-3">
            <textarea
              placeholder="Paste or type the text you want to analyze..."
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              disabled={isLoading}
              className="w-full h-40 px-4 py-2 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
            />
            <Button 
              onClick={handleAnalyzeText} 
              disabled={isLoading || !textInput.trim()}
              className="w-full"
            >
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
              Analyze Text
            </Button>
          </div>
        )}
      </div>

      {result && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-8"
        >
          {/* Detailed Summary Section - Shown First */}
          <div>
            <h2 className="text-2xl font-bold mb-4">📰 Article Summary & Analysis</h2>
            <DetailedSummaryCard
              headline={result.detailedSummary.headline}
              keyTakeaways={result.detailedSummary.keyTakeaways}
              mainTopics={result.detailedSummary.mainTopics}
              crux={result.detailedSummary.crux}
              contentOverview={result.detailedSummary.contentOverview}
              relatedConcerns={result.detailedSummary.relatedConcerns}
              keyPoints={result.detailedSummary.keyPoints}
            />
          </div>

          {/* Verification & Analysis Section */}
          <div>
            <h2 className="text-2xl font-bold mb-4">🔍 Credibility & Verification</h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-6">
                {/* Content Quality Analysis - BEFORE Credibility Score */}
                <ContentQualityAnalysis
                  grammarScore={result.contentQuality.grammarScore}
                  structureScore={result.contentQuality.structureScore}
                  citationScore={result.contentQuality.citationScore}
                  metrics={result.contentQuality.metrics}
                  overallQuality={result.contentQuality.overallQuality}
                />
                <CredibilityScore score={result.credibilityScore} />
                <BiasMeter bias={result.bias} emotionalTone={result.emotionalTone} />
              </div>
              <div className="lg:col-span-2 space-y-6">
                <SourceAnalysis
                  domain={result.sourceAnalysis.domain}
                  trustLevel={result.sourceAnalysis.trustLevel}
                  notes={result.sourceAnalysis.notes}
                />
                <FactCheckList facts={result.factChecks} />
              </div>
            </div>
          </div>

          {/* Learning Flashcards Section */}
          <div>
            <h2 className="text-2xl font-bold mb-4">📚 Study & Learn</h2>
            <Card className="border-blue-200/50 dark:border-blue-900/50 bg-gradient-to-br from-blue-50/50 to-blue-50/20 dark:from-blue-950/20 dark:to-blue-950/10">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookMarked className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  Flashcards Available
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <p className="text-muted-foreground">
                    Master the key concepts from this article with our interactive flashcard system.
                  </p>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400" />
                    <span>{result.learningFlashcards.length} flashcards ready to study</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <div className="h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400" />
                    <span>Track your progress and master the content</span>
                  </div>
                </div>
                <Button
                  onClick={openFlashcards}
                  className="w-full gap-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700"
                >
                  <BookMarked className="h-4 w-4" />
                  Start Studying Flashcards
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </motion.div>
      )}
    </div>
  );
}
