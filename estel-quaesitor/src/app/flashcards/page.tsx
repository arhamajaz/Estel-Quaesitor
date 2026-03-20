"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeft, ChevronRight, BookMarked, ArrowLeft, Volume2 } from "lucide-react";
import { useAnalysis } from "@/lib/AnalysisContext";
import type { Flashcard } from "@/lib/mock-analysis";

export default function FlashcardsPage() {
  const router = useRouter();
  const { analysisResult } = useAnalysis();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [articleTitle, setArticleTitle] = useState("Article");

  useEffect(() => {
    if (analysisResult) {
      setFlashcards(analysisResult.learningFlashcards);
      setArticleTitle(analysisResult.detailedSummary.headline);
    }
  }, [analysisResult]);

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? flashcards.length - 1 : prev - 1));
    setIsFlipped(false);
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev === flashcards.length - 1 ? 0 : prev + 1));
    setIsFlipped(false);
  };

  const goToCard = (index: number) => {
    setCurrentIndex(index);
    setIsFlipped(false);
  };

  if (flashcards.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-muted-foreground">No flashcards available</p>
          <p className="text-sm text-muted-foreground">Please analyze an article first to generate flashcards.</p>
          <Button onClick={() => router.push("/analyze")} className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Go to Analyzer
          </Button>
        </div>
      </div>
    );
  }

  const currentCard = flashcards[currentIndex];
  const progress = ((currentIndex + 1) / flashcards.length) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-primary/5 to-background py-8">
      <div className="container max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4 mb-8"
        >
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.back()}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </div>
          <div>
            <h1 className="text-4xl md:text-5xl font-bold">📚 Study Flashcards</h1>
            <p className="text-lg text-muted-foreground mt-2">
              {articleTitle}
            </p>
          </div>
        </motion.div>

        {/* Main Flashcard */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <div
            className="w-full cursor-pointer perspective"
            onClick={() => setIsFlipped(!isFlipped)}
          >
            <motion.div
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{ duration: 0.6 }}
              style={{ transformStyle: "preserve-3d" }}
              className="relative w-full min-h-[500px] md:min-h-[600px]"
            >
              {/* Front - Question */}
              <div
                className="absolute w-full h-full backface-hidden flex flex-col items-center justify-center p-8 md:p-12 text-center bg-gradient-to-br from-primary/15 via-blue-500/10 to-primary/5 border-2 border-primary/40 rounded-2xl shadow-xl hover:shadow-2xl transition-shadow"
                style={{ backfaceVisibility: "hidden" }}
              >
                <div className="space-y-6 w-full">
                  <div className="inline-block px-4 py-2 bg-primary/20 rounded-full">
                    <span className="text-sm font-semibold text-primary">
                      Question {currentIndex + 1} of {flashcards.length}
                    </span>
                  </div>
                  <div>
                    <h2 className="text-3xl md:text-4xl font-bold leading-tight break-words">
                      {currentCard.question}
                    </h2>
                  </div>
                  <div className="pt-6 border-t border-primary/20">
                    <p className="text-sm text-muted-foreground">
                      Click the card to reveal the answer
                    </p>
                  </div>
                </div>
              </div>

              {/* Back - Answer */}
              <div
                className="absolute w-full h-full backface-hidden flex flex-col items-center justify-center p-8 md:p-12 text-center bg-gradient-to-br from-primary to-primary/80 text-primary-foreground border-2 border-primary rounded-2xl shadow-xl"
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                }}
              >
                <div className="space-y-6 w-full">
                  <div className="inline-block px-4 py-2 bg-white/20 rounded-full">
                    <span className="text-sm font-semibold">Answer</span>
                  </div>
                  <div>
                    <p className="text-2xl md:text-3xl font-semibold leading-relaxed break-words">
                      {currentCard.answer}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Progress Bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mb-8 space-y-2"
        >
          <div className="flex justify-between items-center text-sm">
            <span className="font-semibold">Progress</span>
            <span className="text-muted-foreground">{Math.round(progress)}%</span>
          </div>
          <div className="w-full h-3 bg-muted rounded-full overflow-hidden border border-border">
            <motion.div
              className="h-full bg-gradient-to-r from-primary to-blue-500"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
          </div>
        </motion.div>

        {/* Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="space-y-6"
        >
          {/* Main Navigation */}
          <div className="flex items-center justify-between gap-4">
            <Button
              variant="outline"
              size="lg"
              onClick={goToPrevious}
              className="gap-2 flex-1 md:flex-none"
            >
              <ChevronLeft className="h-5 w-5" />
              Previous
            </Button>

            <div className="text-center px-4">
              <p className="text-lg font-semibold">
                Card {currentIndex + 1} / {flashcards.length}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {isFlipped ? "Answer visible" : "Click card to reveal answer"}
              </p>
            </div>

            <Button
              variant="outline"
              size="lg"
              onClick={goToNext}
              className="gap-2 flex-1 md:flex-none"
            >
              Next
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>

          {/* Quick Navigation Grid */}
          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="text-lg">Jump to Card</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-5 md:grid-cols-10 gap-2">
                {flashcards.map((_, index) => (
                  <motion.button
                    key={index}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => goToCard(index)}
                    className={`aspect-square rounded-lg font-semibold text-sm transition-all ${
                      index === currentIndex
                        ? "bg-primary text-primary-foreground shadow-lg"
                        : "bg-muted hover:bg-muted/80 text-muted-foreground"
                    }`}
                  >
                    {index + 1}
                  </motion.button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Study Tips */}
          <Card className="bg-amber-50/50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <span>💡</span> Study Tips for Success
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex gap-2">
                  <span className="font-semibold text-amber-700 dark:text-amber-400">1.</span>
                  <span>Try to recall the answer before flipping the card</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-semibold text-amber-700 dark:text-amber-400">2.</span>
                  <span>Review each card at least 3 times for better retention</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-semibold text-amber-700 dark:text-amber-400">3.</span>
                  <span>Understand the concepts, don't just memorize</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-semibold text-amber-700 dark:text-amber-400">4.</span>
                  <span>Take breaks every 10-15 cards for better focus</span>
                </li>
              </ul>
            </CardContent>
          </Card>

          {/* Completion Card */}
          {currentIndex === flashcards.length - 1 && (
            <Card className="bg-green-50/50 dark:bg-green-950/30 border-green-200 dark:border-green-900/50">
              <CardHeader>
                <CardTitle className="text-lg">🎉 Almost Done!</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  You're on the last flashcard. Consider repeating the deck to reinforce your knowledge.
                </p>
                <div className="flex gap-2">
                  <Button
                    onClick={() => goToCard(0)}
                    variant="default"
                    className="gap-2"
                  >
                    Start Over
                  </Button>
                  <Button onClick={() => router.back()} variant="outline" className="gap-2">
                    Back to Analysis
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </motion.div>
      </div>
    </div>
  );
}
