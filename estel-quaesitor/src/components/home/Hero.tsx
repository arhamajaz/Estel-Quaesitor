"use client";

import { motion } from "framer-motion";
import { ArrowRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

export function Hero() {
  const router = useRouter();
  const [bookIndex, setBookIndex] = useState(0);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.3,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5 },
    },
  };

  const bookPages = [
    {
      left: {
        headline: "AI Revolutionizes Fact-Checking",
        content:
          "Artificial Intelligence is transforming how we verify information. Machine learning algorithms can now detect misinformation with 95% accuracy, helping combat fake news at scale.",
        highlights: ["AI", "verify information", "95% accuracy"],
      },
      right: {
        headline: "Breaking News: Truth Detection",
        content:
          "New technologies enable real-time fact verification across social media platforms. Advanced algorithms analyze content patterns and source credibility instantly.",
        highlights: ["real-time", "fact verification", "Advanced algorithms"],
      },
    },
    {
      left: {
        headline: "Quantum Computing Breakthrough",
        content:
          "Scientists achieve new milestone in quantum computing. Recent studies show quantum computers can solve complex problems 1000x faster than traditional supercomputers.",
        highlights: ["Quantum Computing", "breakthrough", "1000x faster"],
      },
      right: {
        headline: "Future of Information Security",
        content:
          "Quantum encryption promises unhackable communication networks. Organizations worldwide are preparing for post-quantum cryptography to protect sensitive data.",
        highlights: ["Quantum encryption", "unhackable", "cryptography"],
      },
    },
    {
      left: {
        headline: "Brain Plasticity Discovery",
        content:
          "New neuroscience research reveals the adult brain is more malleable than previously thought. Neuroplasticity research shows our brains can form new neural connections throughout life.",
        highlights: ["Brain Plasticity", "malleable", "neural connections"],
      },
      right: {
        headline: "Learning Never Stops",
        content:
          "Groundbreaking studies confirm that learning ability persists from childhood to old age. The human brain demonstrates remarkable adaptability and growth potential.",
        highlights: ["learning ability", "adaptability", "growth potential"],
      },
    },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setBookIndex((prev) => (prev + 1) % bookPages.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [bookPages.length]);

  const highlightText = (text: string, highlights: string[]) => {
    return text.split(" ").map((word: string, i: number) => {
      const isHighlighted = highlights.some(
        (h: string) =>
          word.toLowerCase().includes(h.toLowerCase()) ||
          h.toLowerCase().includes(word.toLowerCase())
      );
      return (
        <span
          key={i}
          className={
            isHighlighted
              ? "bg-yellow-300/70 font-semibold px-0.5 rounded"
              : ""
          }
        >
          {word}{" "}
        </span>
      );
    });
  };

  return (
    <section className="container grid items-center gap-12 pb-8 pt-6 md:py-10 md:grid-cols-2 relative overflow-hidden">
      {/* Newspaper Collage Background */}
      <div className="absolute inset-0 -z-10 opacity-35 pointer-events-none overflow-hidden">
        {/* Background collage pattern */}
        <div 
          className="absolute inset-0 w-full h-full"
          style={{
            backgroundImage: `
              linear-gradient(45deg, transparent 48%, rgba(0,0,0,0.08) 49%, rgba(0,0,0,0.08) 51%, transparent 52%),
              linear-gradient(-45deg, transparent 48%, rgba(0,0,0,0.08) 49%, rgba(0,0,0,0.08) 51%, transparent 52%),
              repeating-linear-gradient(0deg, transparent 0, transparent 2px, rgba(0,0,0,0.04) 2px, rgba(0,0,0,0.04) 4px),
              repeating-linear-gradient(90deg, transparent 0, transparent 2px, rgba(0,0,0,0.04) 2px, rgba(0,0,0,0.04) 4px),
              repeating-linear-gradient(45deg, transparent 0px, transparent 10px, rgba(0,0,0,0.02) 10px, rgba(0,0,0,0.02) 20px)
            `,
            backgroundSize: '200px 200px, 200px 200px, 100% 100%, 100% 100%, 400px 400px',
            backgroundPosition: '0 0, 100px 100px, 0 0, 0 0, 0 0',
          }}
        />
        
        {/* Newspaper text snippets layer - Much more prominent */}
        <div className="absolute inset-0 w-full h-full font-serif text-gray-700 leading-tight overflow-hidden">
          
          {/* Top left large clipping */}
          <div className="absolute top-0 left-0 w-2/5 h-2/5 opacity-70 rotate-12 transform -translate-x-8 -translate-y-8">
            <div className="text-sm font-bold uppercase tracking-wider border-b-2 border-gray-400 pb-2 mb-2">EXTRA! EXTRA!</div>
            <div className="text-xs leading-relaxed">
              <div className="font-bold mb-1">Breaking News</div>
              <div className="line-clamp-4">The truth is revealed through careful analysis and verification. AI-powered tools detect misinformation.</div>
            </div>
          </div>
          
          {/* Top right clipping */}
          <div className="absolute top-0 right-0 w-1/3 h-1/3 opacity-70 -rotate-6 transform translate-x-12 -translate-y-4">
            <div className="text-xs font-bold uppercase border-b border-gray-400 pb-1 mb-2">Headlines</div>
            <div className="text-xs line-clamp-5">Fact checking technology advances. Real-time verification across platforms. Misinformation detection improves.</div>
          </div>
          
          {/* Bottom left clipping */}
          <div className="absolute bottom-0 left-0 w-1/3 h-2/5 opacity-70 -rotate-12 transform -translate-x-12 translate-y-8">
            <div className="text-xs font-bold uppercase border-b border-gray-400 pb-1 mb-2">Verified</div>
            <div className="text-xs leading-relaxed line-clamp-6">
              Lorem ipsum dolor sit amet. Truth detection systems. Credibility analysis tools. Source verification methods.
            </div>
          </div>
          
          {/* Bottom right clipping */}
          <div className="absolute bottom-0 right-0 w-2/5 h-1/3 opacity-70 rotate-3 transform translate-x-6 translate-y-4">
            <div className="text-xs font-bold uppercase border-b-2 border-gray-400 pb-2 mb-2">Analysis</div>
            <div className="text-xs leading-relaxed">
              <span className="font-bold">Credibility Score:</span> Assessed in real-time. Detection and verification of sources. AI-powered insights deliver comprehensive news analysis.
            </div>
          </div>
          
          {/* Center paper details - left side */}
          <div className="absolute top-1/4 left-0 w-1/2 h-1/3 opacity-70 -rotate-3 transform -translate-x-4">
            <div className="text-xs font-bold uppercase border-b border-gray-400 pb-1 mb-2">News Network</div>
            <div className="text-xs line-clamp-5">Comprehensive analysis. Real-time verification. AI-powered insights and detailed reports.</div>
          </div>

          {/* Center paper details - right side */}
          <div className="absolute top-2/3 right-0 w-1/3 h-1/4 opacity-70 rotate-6 transform translate-x-8 translate-y-2">
            <div className="text-xs font-bold uppercase border-b border-gray-400 pb-1 mb-1">Article Review</div>
            <div className="text-xs line-clamp-3">Detailed source analysis and bias detection.</div>
          </div>
        </div>

        {/* Paper texture overlay */}
        <div 
          className="absolute inset-0"
          style={{
            backgroundImage: `
              radial-gradient(circle at 20% 50%, rgba(0,0,0,0.02) 1px, transparent 1px),
              radial-gradient(circle at 60% 70%, rgba(0,0,0,0.02) 1.5px, transparent 1.5px),
              radial-gradient(circle at 80% 10%, rgba(0,0,0,0.015) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px, 70px 70px, 100px 100px',
          }}
        />
      </div>

      {/* Left Content */}
      <motion.div
        className="flex max-w-[900px] flex-col items-start gap-6 pl-8 relative z-10"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.h1
          variants={itemVariants}
          className="text-3xl font-extrabold leading-tight tracking-tighter md:text-5xl lg:text-6xl lg:leading-[1.1]"
        >
          Verify the Truth <br className="hidden sm:inline" />
          with AI-Powered Analysis
        </motion.h1>
        <motion.p
          variants={itemVariants}
          className="max-w-[700px] text-lg text-muted-foreground sm:text-xl"
        >
          Instantly check article credibility, detect bias, and verify facts.
          Don&apos;t let fake news mislead you.
        </motion.p>

        <motion.div
          variants={itemVariants}
          className="flex w-full max-w-sm items-center space-x-2 pt-4"
        >
          <div className="relative w-full">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="url"
              placeholder="Paste article URL here..."
              className="pl-9"
            />
          </div>
          <Button onClick={() => router.push("/analyze")}>
            Analyze <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </motion.div>
      </motion.div>

      {/* Right Side - Animated Book */}
      <motion.div
        className="hidden md:flex items-center justify-center perspective flex-col relative z-10"
        initial={{ opacity: 0, x: 50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, delay: 0.3 }}
      >
        {/* Heading */}
        <motion.h2
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
          className="text-2xl font-bold text-center mb-6 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent"
        >
          ✨ Random Facts ✨
        </motion.h2>

        <div className="relative w-full max-w-2xl">
          {/* Newspaper texture SVG */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ opacity: 0.05 }}>
            <defs>
              <filter id="paper-texture">
                <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="4" result="noise" />
                <feDisplacementMap in="SourceGraphic" in2="noise" scale="2" />
              </filter>
            </defs>
          </svg>

          {/* Book Container */}
          <div
            className="relative mx-auto"
            style={{
              perspective: "1200px",
              width: "480px",
              height: "360px",
            }}
          >
            {/* Spine/Binding */}
            <div className="absolute left-1/2 top-0 bottom-0 w-1 bg-gray-800 z-20 transform -translate-x-1/2">
              <div className="absolute inset-0 bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900" />
            </div>

            {/* Left Page */}
            <motion.div
              key={`left-${bookIndex}`}
              initial={{ opacity: 0, rotateY: -20 }}
              animate={{ opacity: 1, rotateY: 0 }}
              exit={{ opacity: 0, rotateY: 20 }}
              transition={{ duration: 0.6 }}
              className="absolute left-0 top-0 w-1/2 h-full"
              style={{
                transformStyle: "preserve-3d",
                perspective: "1000px",
              }}
            >
              <div 
                className="h-full shadow-xl rounded-l-md p-5 flex flex-col border-r border-gray-300 overflow-hidden"
                style={{
                  backgroundImage: `
                    repeating-linear-gradient(
                      90deg,
                      rgba(0, 0, 0, 0.02) 0px,
                      rgba(0, 0, 0, 0.02) 1px,
                      transparent 1px,
                      transparent 2px
                    ),
                    repeating-linear-gradient(
                      0deg,
                      rgba(0, 0, 0, 0.03) 0px,
                      rgba(0, 0, 0, 0.03) 1px,
                      transparent 1px,
                      transparent 2px
                    )
                  `,
                  backgroundColor: '#f5f3f0',
                  backgroundBlendMode: 'multiply',
                }}
              >
                {/* Newspaper texture overlay */}
                <div 
                  className="absolute inset-0 opacity-10 pointer-events-none"
                  style={{
                    backgroundImage: `
                      radial-gradient(circle at 20% 50%, rgba(0,0,0,0.1) 1px, transparent 1px),
                      radial-gradient(circle at 60% 70%, rgba(0,0,0,0.1) 1.5px, transparent 1.5px),
                      radial-gradient(circle at 80% 10%, rgba(0,0,0,0.1) 1px, transparent 1px)
                    `,
                    backgroundSize: '50px 50px, 70px 70px, 100px 100px',
                  }}
                />

                {/* Page Content */}
                <div className="relative z-10">
                  {/* Page Header */}
                  <div className="border-b-2 border-gray-400 pb-3 mb-4">
                    <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                      PAGE {bookIndex * 2 + 1}
                    </h3>
                  </div>

                  {/* Page Content */}
                  <div className="flex-1 overflow-hidden">
                    <h2 className="text-sm font-bold text-gray-900 mb-2 leading-snug font-serif">
                      {bookPages[bookIndex].left.headline}
                    </h2>
                    <p className="text-xs text-gray-800 leading-relaxed text-justify font-serif">
                      {highlightText(
                        bookPages[bookIndex].left.content,
                        bookPages[bookIndex].left.highlights
                      )}
                    </p>
                  </div>

                  {/* Page Number */}
                  <div className="text-center pt-3 border-t border-gray-400 mt-4">
                    <span className="text-xs text-gray-600 font-semibold">
                      {bookIndex * 2 + 1}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Right Page */}
            <motion.div
              key={`right-${bookIndex}`}
              initial={{ opacity: 0, rotateY: 20 }}
              animate={{ opacity: 1, rotateY: 0 }}
              exit={{ opacity: 0, rotateY: -20 }}
              transition={{ duration: 0.6 }}
              className="absolute right-0 top-0 w-1/2 h-full"
              style={{
                transformStyle: "preserve-3d",
                perspective: "1000px",
              }}
            >
              <div 
                className="h-full shadow-xl rounded-r-md p-5 flex flex-col border-l border-gray-300 overflow-hidden"
                style={{
                  backgroundImage: `
                    repeating-linear-gradient(
                      90deg,
                      rgba(0, 0, 0, 0.02) 0px,
                      rgba(0, 0, 0, 0.02) 1px,
                      transparent 1px,
                      transparent 2px
                    ),
                    repeating-linear-gradient(
                      0deg,
                      rgba(0, 0, 0, 0.03) 0px,
                      rgba(0, 0, 0, 0.03) 1px,
                      transparent 1px,
                      transparent 2px
                    )
                  `,
                  backgroundColor: '#f5f3f0',
                  backgroundBlendMode: 'multiply',
                }}
              >
                {/* Newspaper texture overlay */}
                <div 
                  className="absolute inset-0 opacity-10 pointer-events-none"
                  style={{
                    backgroundImage: `
                      radial-gradient(circle at 20% 50%, rgba(0,0,0,0.1) 1px, transparent 1px),
                      radial-gradient(circle at 60% 70%, rgba(0,0,0,0.1) 1.5px, transparent 1.5px),
                      radial-gradient(circle at 80% 10%, rgba(0,0,0,0.1) 1px, transparent 1px)
                    `,
                    backgroundSize: '50px 50px, 70px 70px, 100px 100px',
                  }}
                />

                {/* Page Content */}
                <div className="relative z-10">
                  {/* Page Header */}
                  <div className="border-b-2 border-gray-400 pb-3 mb-4">
                    <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                      PAGE {bookIndex * 2 + 2}
                    </h3>
                  </div>

                  {/* Page Content */}
                  <div className="flex-1 overflow-hidden">
                    <h2 className="text-sm font-bold text-gray-900 mb-2 leading-snug font-serif">
                      {bookPages[bookIndex].right.headline}
                    </h2>
                    <p className="text-xs text-gray-800 leading-relaxed text-justify font-serif">
                      {highlightText(
                        bookPages[bookIndex].right.content,
                        bookPages[bookIndex].right.highlights
                      )}
                    </p>
                  </div>

                  {/* Page Number */}
                  <div className="text-center pt-3 border-t border-gray-400 mt-4">
                    <span className="text-xs text-gray-600 font-semibold">
                      {bookIndex * 2 + 2}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Book Shadow */}
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-black/20 via-transparent to-black/20 rounded-md pointer-events-none"
              style={{
                boxShadow:
                  "0 20px 60px rgba(0,0,0,0.3), inset -1px 0 20px rgba(0,0,0,0.1), inset 1px 0 20px rgba(0,0,0,0.1)",
              }}
            />

            {/* Page Turn Indicator */}
            <motion.div
              className="absolute -bottom-8 left-1/2 transform -translate-x-1/2"
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{
                duration: 2,
                repeat: Infinity,
              }}
            >
              <div className="flex flex-col items-center gap-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className={`w-1 h-1 rounded-full transition-colors ${
                      i === bookIndex % 3
                        ? "bg-primary"
                        : "bg-gray-400"
                    }`}
                  />
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
