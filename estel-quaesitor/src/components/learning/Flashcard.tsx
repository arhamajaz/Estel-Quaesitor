"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";

interface FlashcardProps {
  question: string;
  answer: string;
}

export function Flashcard({ question, answer }: FlashcardProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  return (
    <div className="perspective-1000 w-full h-64" onClick={() => setIsFlipped(!isFlipped)}>
      <motion.div
        className="relative w-full h-full transition-all duration-500 transform-style-3d cursor-pointer"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.6 }}
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Front */}
        <Card className="absolute w-full h-full backface-hidden flex items-center justify-center p-6 text-center bg-card border-primary/20 hover:border-primary/50 transition-colors">
          <CardContent className="p-0">
            <h3 className="text-xl font-semibold">{question}</h3>
            <p className="text-sm text-muted-foreground mt-4">(Click to flip)</p>
          </CardContent>
        </Card>

        {/* Back */}
        <Card
          className="absolute w-full h-full backface-hidden flex items-center justify-center p-6 text-center bg-primary text-primary-foreground transform rotate-y-180"
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
        >
          <CardContent className="p-0">
            <p className="text-lg font-medium">{answer}</p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
