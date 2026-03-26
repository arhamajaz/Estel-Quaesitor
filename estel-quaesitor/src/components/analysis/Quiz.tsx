"use client";

import { useState } from "react";
import { CheckCircle2, XCircle, Info, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

interface QuizProps {
  quiz: QuizQuestion[];
}

export function Quiz({ quiz }: QuizProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});

  const handleOptionClick = (questionIdx: number, option: string) => {
    if (selectedAnswers[questionIdx]) return; // Already answered
    
    setSelectedAnswers(prev => ({
      ...prev,
      [questionIdx]: option
    }));
  };

  if (!quiz || quiz.length === 0) return null;

  return (
    <div className="space-y-12">
      <div className="flex items-center gap-3 border-b border-zinc-800 pb-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
          <HelpCircle className="h-6 w-6" />
        </div>
        <div>
          <h3 className="text-2xl font-bold text-zinc-100">Comprehension Quiz</h3>
          <p className="text-sm text-zinc-500">Test your understanding of the analyzed content.</p>
        </div>
      </div>

      <div className="grid gap-8">
        {quiz.map((item, qIdx) => {
          const userAnswer = selectedAnswers[qIdx];
          const isAnswered = !!userAnswer;

          return (
            <div 
              key={qIdx}
              className="group relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950/50 p-6 transition-all hover:border-zinc-700 md:p-8"
            >
              {/* Question Header */}
              <div className="mb-6 flex items-start gap-4">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-500">
                  {qIdx + 1}
                </span>
                <h4 className="text-lg font-medium leading-relaxed text-zinc-100">
                  {item.question}
                </h4>
              </div>

              {/* Options Grid */}
              <div className="grid gap-3 sm:grid-cols-2">
                {item.options.map((option, oIdx) => {
                  const isCorrect = option === item.correctAnswer;
                  const isSelected = userAnswer === option;
                  const showSuccess = isAnswered && isCorrect;
                  const showError = isAnswered && isSelected && !isCorrect;

                  return (
                    <button
                      key={oIdx}
                      disabled={isAnswered}
                      onClick={() => handleOptionClick(qIdx, option)}
                      className={cn(
                        "relative flex items-center justify-between rounded-xl border p-4 text-left text-sm transition-all md:text-base",
                        !isAnswered && "border-zinc-800 bg-zinc-900/50 hover:border-emerald-500/50 hover:bg-zinc-900",
                        isAnswered && !isCorrect && !isSelected && "border-zinc-900 bg-zinc-950 opacity-40 grayscale-[0.5]",
                        showSuccess && "border-emerald-500 bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20",
                        showError && "border-red-500 bg-red-500/10 text-red-400 ring-1 ring-red-500/20"
                      )}
                    >
                      <span className="pr-8">{option}</span>
                      
                      <div className="absolute right-4 shrink-0">
                        {showSuccess && <CheckCircle2 className="h-5 w-5 text-emerald-500" />}
                        {showError && <XCircle className="h-5 w-5 text-red-500" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Explanation Reveal */}
              <AnimatePresence>
                {isAnswered && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                    className="mt-6 overflow-hidden"
                  >
                    <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 md:p-5">
                      <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-400">
                        <Info className="h-4 w-4" />
                        Explanation
                      </div>
                      <p className="text-sm leading-relaxed text-zinc-300">
                        {item.explanation}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}
