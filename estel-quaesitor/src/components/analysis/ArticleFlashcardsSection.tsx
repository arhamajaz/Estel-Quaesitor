import { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, BookMarked } from "lucide-react";
import type { LearningFlashcard as Flashcard } from "@/types/api";

interface ArticleFlashcardsSectionProps {
  flashcards: Flashcard[];
}

export function ArticleFlashcardsSection({
  flashcards,
}: ArticleFlashcardsSectionProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? flashcards.length - 1 : prev - 1));
    setIsFlipped(false);
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev === flashcards.length - 1 ? 0 : prev + 1));
    setIsFlipped(false);
  };

  const currentFlashcard = flashcards[currentIndex];

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-blue-50/50 to-transparent dark:from-blue-950/20 w-full">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2">
          <BookMarked className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          📚 Study Flashcards ({flashcards.length})
        </CardTitle>
        <p className="text-sm text-muted-foreground mt-2">
          Revise and master the key concepts from this article
        </p>
      </CardHeader>
      <CardContent className="space-y-8">
        {/* Flashcard Display - Fixed Height */}
        <div
          className="w-full min-h-96 cursor-pointer"
          onClick={() => setIsFlipped(!isFlipped)}
        >
          <motion.div
            className="relative w-full h-96"
            animate={{ rotateY: isFlipped ? 180 : 0 }}
            transition={{ duration: 0.6 }}
            style={{ transformStyle: "preserve-3d" }}
          >
            {/* Front - Question */}
            <div
              className="absolute w-full h-full backface-hidden flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-primary/10 to-primary/5 border-2 border-primary/30 hover:border-primary/60 transition-colors rounded-lg"
              style={{ backfaceVisibility: "hidden" }}
            >
              <div className="space-y-4 w-full">
                <div className="text-sm font-medium text-primary">Question</div>
                <h3 className="text-xl md:text-2xl font-bold leading-relaxed break-words">
                  {currentFlashcard.front}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Click to reveal answer
                </p>
              </div>
            </div>

            {/* Back - Answer */}
            <div
              className="absolute w-full h-full backface-hidden flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-primary to-primary/80 text-primary-foreground border-2 border-primary rounded-lg"
              style={{
                backfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
              }}
            >
              <div className="space-y-4 w-full">
                <div className="text-sm font-medium opacity-90">Answer</div>
                <p className="text-lg md:text-xl font-medium leading-relaxed break-words">
                  {currentFlashcard.back}
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Navigation Controls */}
        <div className="flex items-center justify-between gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={goToPrevious}
            className="h-10 w-10 flex-shrink-0"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <div className="flex flex-col items-center gap-3 flex-1">
            <span className="text-sm font-semibold text-muted-foreground">
              Card {currentIndex + 1} of {flashcards.length}
            </span>
            {/* Progress Bar */}
            <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-primary"
                initial={{ width: 0 }}
                animate={{
                  width: `${((currentIndex + 1) / flashcards.length) * 100}%`,
                }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>

          <Button
            variant="outline"
            size="icon"
            onClick={goToNext}
            className="h-10 w-10 flex-shrink-0"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Quick Navigation Dots */}
        <div className="flex flex-wrap justify-center gap-2">
          {flashcards.map((_, index) => (
            <button
              key={index}
              onClick={() => {
                setCurrentIndex(index);
                setIsFlipped(false);
              }}
              className={`h-2 rounded-full transition-all ${
                index === currentIndex
                  ? "bg-primary w-8"
                  : "bg-muted-foreground/30 w-2 hover:bg-muted-foreground/50"
              }`}
              aria-label={`Go to flashcard ${index + 1}`}
            />
          ))}
        </div>

        {/* Study Tip */}
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-lg p-4">
          <p className="text-sm text-amber-900 dark:text-amber-200">
            <strong>💡 Study Tip:</strong> Review each flashcard at least 3 times.
            Understand the answers, don&apos;t just memorize them. Try to recall answers
            before flipping the card.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
