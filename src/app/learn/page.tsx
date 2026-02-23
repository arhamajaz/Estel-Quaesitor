"use client";

import { useState } from "react";
// Wait, I didn't install Tabs. I'll just use state for tabs or install it.
// Actually, I'll use simple state for now to avoid dependency hell if possible, or just install it.
// Let's use standard shadcn tabs if I had them, but I only installed 'button', 'card', 'input', 'label'.
// I'll create a simple Tab implementation here or using state.
// State is safer.

import { Flashcard } from "@/components/learning/Flashcard";
import { Quiz } from "@/components/learning/Quiz";

const mockFlashcards = [
  { question: "What is the primary indicator of a credible source?", answer: "Editorial standards, transparency about funding, and corrections policy." },
  { question: "What is 'confirmation bias'?", answer: "The tendency to search for, interpret, or recall information in a way that confirms one's preexisting beliefs." },
  { question: "How can you verify an image's authenticity?", answer: "Use reverse image search tools like Google Images or TinEye." }
];

const mockQuizQuestions = [
  {
    id: 1,
    text: "Which of the following is a red flag for fake news?",
    options: ["Citing primary sources", "Emotional or sensational headlines", "Clear author attribution", "Neutral tone"],
    correctAnswer: 1
  },
  {
    id: 2,
    text: "What does 'lateral reading' mean?",
    options: ["Reading a book from cover to cover", "Checking what other credible sources say about the website you are on", "Reading only the headlines", "Reading from left to right"],
    correctAnswer: 1
  },
  {
    id: 3,
    text: "Deepfakes are created using which technology?",
    options: ["Photoshop", "Artificial Intelligence (AI)", "CGI", "MS Paint"],
    correctAnswer: 1
  }
];

export default function LearnPage() {
  const [activeTab, setActiveTab] = useState<"flashcards" | "quiz">("flashcards");

  return (
    <div className="container py-8 md:py-12 space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-4">
        <h1 className="text-3xl font-bold">Media Literacy Learning Center</h1>
        <p className="text-muted-foreground">Master the skills to identify misinformation and navigate the digital landscape with confidence.</p>
      </div>

      <div className="flex justify-center space-x-4 mb-8">
        <button
          onClick={() => setActiveTab("flashcards")}
          className={`px-4 py-2 rounded-full transition-colors ${activeTab === "flashcards" ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-secondary/80"}`}
        >
          Flashcards
        </button>
        <button
          onClick={() => setActiveTab("quiz")}
          className={`px-4 py-2 rounded-full transition-colors ${activeTab === "quiz" ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-secondary/80"}`}
        >
          Quiz
        </button>
      </div>

      {activeTab === "flashcards" && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {mockFlashcards.map((card, i) => (
            <Flashcard key={i} question={card.question} answer={card.answer} />
          ))}
        </div>
      )}

      {activeTab === "quiz" && (
        <Quiz questions={mockQuizQuestions} />
      )}
    </div>
  );
}
