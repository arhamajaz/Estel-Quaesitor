"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ShieldAlert,
  Target,
  Lightbulb,
  Users,
  ArrowDown,
  CheckCircle2,
  Zap,
} from "lucide-react";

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
    transition: { duration: 0.8 },
  },
};

export default function AboutPage() {
  const scrollToContent = () => {
    const element = document.getElementById("who-we-are");
    element?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
        className="relative min-h-screen flex flex-col items-center justify-center px-4 py-20 overflow-hidden"
      >
        {/* Background Elements */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-20 right-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl animate-pulse" />
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="max-w-2xl text-center space-y-8"
        >
          {/* Shield Icon */}
          <motion.div variants={itemVariants} className="flex justify-center">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full" />
              <ShieldAlert className="h-20 w-20 text-primary relative" />
            </div>
          </motion.div>

          {/* Main Title */}
          <motion.div variants={itemVariants} className="space-y-4">
            <h1 className="text-5xl md:text-7xl font-bold bg-gradient-to-br from-primary via-blue-500 to-purple-600 bg-clip-text text-transparent">
              TruthLens
            </h1>
            <h2 className="text-2xl md:text-4xl font-bold text-foreground">
              🛡️ About Fake News Detector
            </h2>
            <p className="text-lg text-muted-foreground font-medium">
              <span className="text-primary">Alternative Name:</span> Estel-Quaesitor
            </p>
          </motion.div>

          {/* Tagline */}
          <motion.div
            variants={itemVariants}
            className="space-y-3 bg-gradient-to-r from-primary/10 via-transparent to-blue-500/10 p-8 rounded-2xl border border-primary/20"
          >
            <p className="text-xl md:text-2xl font-semibold text-primary">
              &quot;Empowering Truth in the Age of AI-Generated Misinformation&quot;
            </p>
            <p className="text-base text-muted-foreground leading-relaxed">
              In an era where artificial intelligence can create convincing false
              narratives in seconds, we&apos;re building the intelligent defense system
              our society desperately needs.
            </p>
          </motion.div>

          {/* CTA Button */}
          <motion.div variants={itemVariants}>
            <Button
              size="lg"
              className="gap-2 group"
              onClick={scrollToContent}
            >
              Learn More <ArrowDown className="h-4 w-4 group-hover:translate-y-1 transition-transform" />
            </Button>
          </motion.div>
        </motion.div>
      </motion.section>

      {/* Content Sections */}
      <motion.section
        id="who-we-are"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="py-20 px-4 max-w-6xl mx-auto"
      >
        <div className="space-y-16">
          {/* Who Are We */}
          <Card className="border-primary/20 overflow-hidden">
            <div className="grid md:grid-cols-[1fr_1.5fr] gap-8 p-8">
              <motion.div
                variants={itemVariants}
                initial="hidden"
                whileInView="visible"
                className="flex items-center justify-center"
              >
                <div className="relative">
                  <div className="absolute inset-0 bg-primary/30 blur-2xl rounded-full" />
                  <Users className="h-24 w-24 text-primary relative" />
                </div>
              </motion.div>
              <motion.div
                variants={itemVariants}
                initial="hidden"
                whileInView="visible"
                className="space-y-4"
              >
                <h3 className="text-3xl font-bold">Who Are We?</h3>
                <p className="text-muted-foreground leading-relaxed text-lg">
                  We are a team of computer science students passionate about using
                  AI to solve real-world problems. In an era where fake news spreads
                  faster than truth, we built this tool to help people verify
                  information before they share it.
                </p>
                <div className="space-y-2 pt-4 border-t border-border">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-muted-foreground">
                      Dedicated to fighting misinformation
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-muted-foreground">
                      Built by students, for the community
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-muted-foreground">
                      Continuously improving with AI
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>
          </Card>

          {/* The Problem */}
          <Card className="border-red-200/50 dark:border-red-900/50 bg-red-50/30 dark:bg-red-950/20">
            <div className="grid md:grid-cols-[1.5fr_1fr] gap-8 p-8">
              <motion.div
                variants={itemVariants}
                initial="hidden"
                whileInView="visible"
                className="space-y-4 order-2 md:order-1"
              >
                <h3 className="text-3xl font-bold">The Problem We Saw</h3>
                <div className="space-y-4 text-muted-foreground text-lg leading-relaxed">
                  <p>
                    Every day, millions of people share news without verifying its
                    authenticity. WhatsApp forwards, viral tweets, and sensational
                    headlines spread misinformation that affects elections, public
                    health, and society.
                  </p>
                  <p>
                    With generative AI, creating convincing fake news is now instant
                    and free. We realized that fighting AI-generated misinformation
                    requires an AI-powered defense system.
                  </p>
                </div>

                <div className="pt-6 space-y-3 border-t border-border">
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
                    <p className="text-sm">
                      <strong>Viral Spread:</strong> Misinformation spreads 6x faster
                      than truth on social media
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
                    <p className="text-sm">
                      <strong>AI Risk:</strong> Deepfakes and AI-generated content are
                      becoming indistinguishable
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
                    <p className="text-sm">
                      <strong>Real Impact:</strong> Misinformation has real consequences
                      on society and democracy
                    </p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                variants={itemVariants}
                initial="hidden"
                whileInView="visible"
                className="flex items-center justify-center order-1 md:order-2"
              >
                <div className="relative">
                  <div className="absolute inset-0 bg-red-500/30 blur-2xl rounded-full" />
                  <ShieldAlert className="h-24 w-24 text-red-600 relative" />
                </div>
              </motion.div>
            </div>
          </Card>

          {/* The Turning Point */}
          <Card className="border-amber-200/50 dark:border-amber-900/50 bg-amber-50/30 dark:bg-amber-950/20">
            <div className="grid md:grid-cols-[1fr_1.5fr] gap-8 p-8">
              <motion.div
                variants={itemVariants}
                initial="hidden"
                whileInView="visible"
                className="flex items-center justify-center"
              >
                <div className="relative">
                  <div className="absolute inset-0 bg-amber-500/30 blur-2xl rounded-full" />
                  <Lightbulb className="h-24 w-24 text-amber-600 relative" />
                </div>
              </motion.div>
              <motion.div
                variants={itemVariants}
                initial="hidden"
                whileInView="visible"
                className="space-y-4"
              >
                <h3 className="text-3xl font-bold">The Turning Point</h3>
                <p className="text-muted-foreground leading-relaxed text-lg">
                  During the COVID-19 pandemic, we witnessed how fake news created
                  panic and confusion in our own communities. From vaccine
                  misinformation to false health claims, we saw firsthand how
                  rapidly unverified information could spread and harm people.
                </p>
                <p className="text-muted-foreground leading-relaxed text-lg">
                  We decided to do something about it. Instead of just talking about
                  the problem, we built a solution.
                </p>
                <div className="pt-4 border-t border-border">
                  <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                    ✨ That&apos;s when Estel-Quaesitor was born
                  </p>
                </div>
              </motion.div>
            </div>
          </Card>

          {/* Our Solution */}
          <Card className="border-green-200/50 dark:border-green-900/50 bg-green-50/30 dark:bg-green-950/20">
            <div className="grid md:grid-cols-[1.5fr_1fr] gap-8 p-8">
              <motion.div
                variants={itemVariants}
                initial="hidden"
                whileInView="visible"
                className="space-y-4 order-2 md:order-1"
              >
                <h3 className="text-3xl font-bold">Our Solution</h3>
                <p className="text-muted-foreground leading-relaxed text-lg">
                  Fake News Detector doesn&apos;t just tell you if something is
                  fake—it teaches you WHY. Through AI-powered analysis,
                  fact-checking, and educational tools like flashcards and quizzes,
                  we turn every fact-check into a learning opportunity.
                </p>

                <div className="pt-6 space-y-3 border-t border-border">
                  <div className="flex items-start gap-3">
                    <Zap className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-semibold text-sm">AI-Powered Analysis</p>
                      <p className="text-xs text-muted-foreground">
                        Detects bias, credibility, and emotional manipulation
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Zap className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-semibold text-sm">Fact Verification</p>
                      <p className="text-xs text-muted-foreground">
                        Validates claims against reliable sources
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Zap className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-semibold text-sm">Learn & Master</p>
                      <p className="text-xs text-muted-foreground">
                        Educational tools to build media literacy skills
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                variants={itemVariants}
                initial="hidden"
                whileInView="visible"
                className="flex items-center justify-center order-1 md:order-2"
              >
                <div className="relative">
                  <div className="absolute inset-0 bg-green-500/30 blur-2xl rounded-full" />
                  <Target className="h-24 w-24 text-green-600 relative" />
                </div>
              </motion.div>
            </div>
          </Card>
        </div>
      </motion.section>

      {/* Key Features Section */}
      <motion.section
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="py-20 px-4 bg-gradient-to-b from-primary/5 to-transparent"
      >
        <div className="max-w-6xl mx-auto space-y-12">
          <motion.div
            variants={itemVariants}
            initial="hidden"
            whileInView="visible"
            className="text-center space-y-4"
          >
            <h3 className="text-4xl font-bold">What We Offer</h3>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              A complete platform for detecting misinformation and learning media
              literacy
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            className="grid md:grid-cols-3 gap-6"
          >
            {[
              {
                icon: ShieldAlert,
                title: "Credibility Scoring",
                description:
                  "Get an AI-powered score on how credible and reliable an article is",
              },
              {
                icon: Target,
                title: "Bias Detection",
                description:
                  "Identify political bias and emotional manipulation in news content",
              },
              {
                icon: Lightbulb,
                title: "Fact Verification",
                description: "Verify claims with real data and expert consensus",
              },
              {
                icon: Users,
                title: "Source Analysis",
                description: "Understand the track record and reputation of news sources",
              },
              {
                icon: Zap,
                title: "Interactive Flashcards",
                description:
                  "Learn key concepts from analyzed articles through spaced repetition",
              },
              {
                icon: CheckCircle2,
                title: "Educational Quizzes",
                description:
                  "Test your knowledge of media literacy and critical thinking skills",
              },
            ].map((feature, index) => (
              <motion.div key={index} variants={itemVariants}>
                <Card className="h-full border-primary/20 hover:border-primary/60 transition-colors">
                  <CardHeader>
                    <feature.icon className="h-10 w-10 text-primary mb-2" />
                    <CardTitle className="text-xl">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground text-sm">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </motion.section>

      {/* CTA Section */}
      <motion.section
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="py-20 px-4"
      >
        <div className="max-w-2xl mx-auto text-center space-y-8 bg-gradient-to-r from-primary/10 via-blue-500/10 to-purple-600/10 p-12 rounded-3xl border border-primary/20">
          <motion.div variants={itemVariants} initial="hidden" whileInView="visible">
            <h3 className="text-4xl font-bold">Ready to Fight Misinformation?</h3>
            <p className="text-xl text-muted-foreground mt-4">
              Start analyzing articles and building your media literacy skills today.
            </p>
          </motion.div>
          <motion.div
            variants={itemVariants}
            initial="hidden"
            whileInView="visible"
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Button size="lg" className="gap-2">
              Start Analyzing <Zap className="h-4 w-4" />
            </Button>
            <Button size="lg" variant="outline">
              Learn More
            </Button>
          </motion.div>
        </div>
      </motion.section>

      {/* Footer Section */}
      <motion.section
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="py-12 px-4 border-t border-border bg-muted/30"
      >
        <div className="max-w-6xl mx-auto text-center space-y-4">
          <p className="text-muted-foreground">
            © 2026 Estel-Quaesitor. Built with ❤️ by computer science students fighting
            misinformation.
          </p>
          <p className="text-sm text-muted-foreground">
            &quot;In truth we seek, in truth we stand. Misinformation will not divide us.&quot;
          </p>
        </div>
      </motion.section>
    </div>
  );
}
