"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface FlashcardProps {
  question: string;
  answer: string;
}

export function Flashcard({ question, answer }: FlashcardProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  return (
    <div
      className="group h-64 w-full cursor-pointer [perspective:1000px]"
      onClick={() => setIsFlipped(!isFlipped)}
    >
      <div
        className={cn(
          "relative h-full w-full transition-all duration-500 [transform-style:preserve-3d] will-change-transform",
          isFlipped ? "[transform:rotateY(180deg)]" : ""
        )}
      >
        {/* Front Side */}
        <div 
          className="absolute inset-0 flex flex-col items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 p-6 text-center shadow-lg transition-colors group-hover:bg-zinc-800/80"
          style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
        >
          <span className="mb-2 text-[10px] font-bold uppercase tracking-widest text-emerald-500/80">
            Question
          </span>
          <p className="text-sm font-medium leading-relaxed text-zinc-100">
            {question}
          </p>
          <div className="mt-4 text-[10px] text-zinc-500 transition-colors">
            Click to flip
          </div>
        </div>

        {/* Back Side */}
        <div 
          className="absolute inset-0 flex flex-col items-center justify-center rounded-xl border border-emerald-500/40 bg-zinc-900 p-6 text-center shadow-lg transition-transform"
          style={{ 
            backfaceVisibility: 'hidden', 
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)'
          }}
        >
          <span className="mb-2 text-[10px] font-bold uppercase tracking-widest text-emerald-500">
            Answer
          </span>
          <p className="text-sm leading-relaxed text-zinc-200">
            {answer}
          </p>
        </div>
      </div>
    </div>
  );
}
