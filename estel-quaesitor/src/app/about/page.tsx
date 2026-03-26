"use client";

import { ShieldCheck, Users, Target, Lightbulb, ArrowRight, MessageSquare, AlertTriangle, Zap, Globe, Github, Linkedin, Mail } from "lucide-react";
import { motion } from "framer-motion";

const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6 }
};

const stagger = {
  animate: {
    transition: {
      staggerChildren: 0.1
    }
  }
};

const teamMembers = [
  { name: "Team Lead", role: "Full-Stack Engineer", icon: "👨‍💻" },
  { name: "AI Researcher", role: "LLM Specialist", icon: "🤖" },
  { name: "Data Engineer", role: "Backend Architect", icon: "⚙️" },
  { name: "UI/UX Designer", role: "Frontend Developer", icon: "🎨" },
  { name: "Product Analyst", role: "QA & Documentation", icon: "📊" }
];

export default function AboutPage() {
  return (
    <div className="flex flex-col gap-16 md:gap-24 bg-black text-zinc-100 selection:bg-emerald-500/30 pb-24">
      {/* Hero Section */}
      <section className="relative pt-32 lg:pt-40 px-4 md:px-8">
        <div className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80" aria-hidden="true">
          <div className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-emerald-500 to-emerald-900 opacity-20 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]" style={{clipPath: 'polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)'}}></div>
        </div>

        <div className="container mx-auto">
          <motion.div 
            initial="initial"
            animate="animate"
            variants={stagger}
            className="max-w-4xl"
          >
            <motion.div variants={fadeIn} className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-4 py-1.5 text-sm font-medium text-emerald-400 mb-6">
              <ShieldCheck className="h-4 w-4" />
              <span>TruthLens by Estel-Quaesitor</span>
            </motion.div>
            
            <motion.h1 variants={fadeIn} className="text-5xl font-extrabold tracking-tight md:text-8xl mb-8 bg-gradient-to-b from-white to-zinc-500 bg-clip-text text-transparent leading-[1.1]">
              Seeking Truth in a <br className="hidden md:block" />
              World of Noise.
            </motion.h1>
            
            <motion.p variants={fadeIn} className="text-xl text-zinc-400 leading-relaxed mb-10 max-w-2xl font-medium">
              Estel-Quaesitor is a project born out of a necessity for transparency. 
              Our flagship product, <span className="text-zinc-100 font-bold">TruthLens</span>, is engineered to fundamentally change how we navigate the digital landscape.
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* Why We Built This - Vision Section */}
      <section className="bg-zinc-950/50 border-y border-zinc-800/50 py-16 md:py-32">
        <div className="container mx-auto px-4 md:px-8 max-w-5xl">
          <div className="grid gap-16 lg:grid-cols-2 items-start">
            <div>
              <h2 className="text-3xl font-bold mb-8 flex items-center gap-3">
                <Target className="text-emerald-500 h-8 w-8" />
                The Motivation
              </h2>
              <p className="text-zinc-300 text-lg md:text-xl leading-relaxed mb-10">
                The current information ecosystem is eroding public trust. Digital echo chambers and AI-generated disinformation are becoming indistinguishable from reality.
              </p>
              
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                {[
                  { icon: <Zap className="h-5 w-5" />, text: "Misinformation spreads 6x faster than truth" },
                  { icon: <Globe className="h-5 w-5" />, text: "Echo chambers fragment our shared reality" },
                  { icon: <AlertTriangle className="h-5 w-5" />, text: "AI creation tools make forgery instant" }
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-4 p-4 rounded-xl border border-zinc-800 bg-zinc-900/40">
                    <div className="text-emerald-500">{item.icon}</div>
                    <p className="text-sm font-semibold text-zinc-300">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="rounded-3xl bg-emerald-500/5 border border-emerald-500/20 p-8 md:p-12">
                <h3 className="text-2xl font-bold mb-6 text-emerald-400 flex items-center gap-2">
                  <Lightbulb className="h-6 w-6" /> Our Vision
                </h3>
                <p className="text-lg md:text-xl text-zinc-300 leading-relaxed italic mb-8">
                  "Most tools only say 'Fake' or 'True'. They fail to address the nuance of intent, bias, and technical quality. We aim to fix that."
                </p>
                <div className="p-6 rounded-2xl bg-black border border-zinc-800">
                  <p className="text-zinc-400 font-medium">
                    We've engineered a data-driven system that doesn't just judge, but <span className="text-white font-bold underline decoration-emerald-500 underline-offset-4">explains</span>.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission Grid */}
      <section className="container mx-auto px-4 md:px-8 max-w-6xl">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-6">Our Core Pillars</h2>
          <p className="text-zinc-500 max-w-2xl mx-auto">Engineering a better, transparent, and strictly data-driven future for digital journalism.</p>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {[
            {
              title: "Transparency",
              desc: "Every score is built from traceable data points. We prioritize open assessment over black-box algorithms.",
              icon: <MessageSquare className="h-6 w-6 text-emerald-500" />
            },
            {
              title: "Data Integrity",
              desc: "Cross-referenced analysis from reputable global fact-check networks ensures accuracy in every report.",
              icon: <ShieldCheck className="h-6 w-6 text-emerald-500" />
            },
            {
              title: "Media Literacy",
              desc: "Beyond checking facts, we educate users with learning tools like interactive flashcards and assessments.",
              icon: <Lightbulb className="h-6 w-6 text-emerald-500" />
            }
          ].map((feature, idx) => (
            <div key={idx} className="p-8 rounded-2xl border border-zinc-800 bg-zinc-900/20 hover:border-emerald-500/30 transition-all group">
              <div className="mb-6">{feature.icon}</div>
              <h3 className="text-xl font-bold mb-4">{feature.title}</h3>
              <p className="text-zinc-500 leading-relaxed text-sm">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Who We Are - The Team Grid */}
      <section className="container mx-auto px-4 md:px-8 max-w-6xl">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-bold uppercase tracking-widest text-emerald-400 mb-6">
            <Users className="h-3 w-3" />
            <span>The Engineering Team</span>
          </div>
          <h2 className="text-4xl font-bold mb-6">Built by Developers, for Truth.</h2>
          <p className="text-zinc-500 max-w-3xl mx-auto">
            We are a dedicated team of <span className="text-white font-bold">5 B.Tech Computer Science & Engineering students</span>, 
            combining our passion for AI ethics and full-stack development.
          </p>
        </div>
        
        <div className="flex flex-wrap justify-center gap-6">
          {teamMembers.map((member, idx) => (
            <div key={idx} className="flex flex-col items-center w-full sm:w-[calc(50%-12px)] lg:w-[calc(33.33%-16px)] p-8 rounded-3xl border border-zinc-800 bg-zinc-950/50 hover:bg-zinc-900 transition-all text-center">
              <div className="text-5xl mb-6 bg-zinc-900 h-20 w-20 rounded-2xl flex items-center justify-center border border-zinc-800 group-hover:scale-110 transition-transform">
                {member.icon}
              </div>
              <h4 className="text-xl font-bold mb-1">{member.name}</h4>
              <p className="text-zinc-500 text-sm font-medium mb-6 uppercase tracking-wider">{member.role}</p>
              <div className="flex gap-4">
                <Github className="h-4 w-4 text-zinc-600 hover:text-white cursor-pointer transition-colors" />
                <Linkedin className="h-4 w-4 text-zinc-600 hover:text-white cursor-pointer transition-colors" />
                <Mail className="h-4 w-4 text-zinc-600 hover:text-white cursor-pointer transition-colors" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="container mx-auto px-4 md:px-8 max-w-3xl">
        <div className="relative group overflow-hidden rounded-[2.5rem] bg-emerald-500 p-12 text-black text-center">
          <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
          <h2 className="text-3xl md:text-4xl font-black mb-4">Ready to seek the truth?</h2>
          <p className="font-bold text-lg mb-10 opacity-90 max-w-md mx-auto leading-tight italic">
            "Better data leads to better decisions. Start your analysis now."
          </p>
          <a href="/analyze" className="inline-flex items-center gap-3 bg-black text-white px-10 py-5 rounded-2xl font-black hover:scale-105 transition-transform shadow-2xl">
            Launch TruthLens <ArrowRight className="h-6 w-6" />
          </a>
        </div>
      </section>
    </div>
  );
}
