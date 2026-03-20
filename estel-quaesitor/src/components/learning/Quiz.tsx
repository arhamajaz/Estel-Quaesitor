"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { CheckCircle, XCircle } from "lucide-react";

interface Question {
  id: number;
  text: string;
  options: string[];
  correctAnswer: number; // Index
}

interface QuizProps {
  questions: Question[];
}

export function Quiz({ questions }: QuizProps) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);

  const handleOptionSelect = (index: number) => {
    if (showResult) return;
    setSelectedOption(index);
  };

  const handleNext = () => {
    if (selectedOption === questions[currentQuestion].correctAnswer) {
      setScore(score + 1);
    }

    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setSelectedOption(null);
      setShowResult(false);
    } else {
      setShowResult(true);
    }
  };

  if (showResult) {
    return (
      <Card className="text-center p-8">
        <CardHeader>
          <CardTitle className="text-3xl">Quiz Completed!</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xl mb-4">You scored {score} out of {questions.length}</p>
          <Button onClick={() => {
            setCurrentQuestion(0);
            setSelectedOption(null);
            setShowResult(false);
            setScore(0);
          }}>Restart Quiz</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Question {currentQuestion + 1} of {questions.length}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <h3 className="text-xl font-medium mb-4">{questions[currentQuestion].text}</h3>
        <div className="space-y-2">
          {questions[currentQuestion].options.map((option, index) => (
            <div
              key={index}
              onClick={() => handleOptionSelect(index)}
              className={`p-4 rounded-lg border cursor-pointer transition-colors flex items-center justify-between ${selectedOption === index
                  ? "bg-primary/10 border-primary"
                  : "hover:bg-secondary border-border"
                }`}
            >
              <span>{option}</span>
              {selectedOption === index && <CheckCircle className="h-5 w-5 text-primary" />}
            </div>
          ))}
        </div>
      </CardContent>
      <CardFooter className="justify-end">
        <Button onClick={handleNext} disabled={selectedOption === null}>
          {currentQuestion === questions.length - 1 ? "Finish" : "Next"}
        </Button>
      </CardFooter>
    </Card>
  );
}
