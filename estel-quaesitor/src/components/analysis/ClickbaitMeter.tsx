"use client";

import { AlertTriangle, CheckCircle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface ClickbaitMeterProps {
  score: number;
  reasoning: string;
}

export function ClickbaitMeter({ score, reasoning }: ClickbaitMeterProps) {
  const getStatus = (s: number) => {
    if (s <= 30) return { label: "Low Sensationalism", color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20", icon: <CheckCircle className="h-4 w-4" /> };
    if (s <= 70) return { label: "Moderate Sensationalism", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20", icon: <Info className="h-4 w-4" /> };
    return { label: "High Sensationalism", color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20", icon: <AlertTriangle className="h-4 w-4" /> };
  };

  const status = getStatus(score);

  return (
    <div className={cn("rounded-xl border p-4 backdrop-blur-sm transition-all md:p-6", status.bg, status.border)}>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <div className={cn("flex h-10 w-10 items-center justify-center rounded-lg bg-black/40", status.color)}>
            {status.icon}
          </div>
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-zinc-500">
              Clickbait Assessment
            </h4>
            <div className="flex items-center gap-2">
              <span className={cn("text-lg font-bold", status.color)}>
                {status.label}
              </span>
              <span className="text-sm font-medium text-zinc-500">
                ({score}/100)
              </span>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full md:w-64">
          <div className="mb-2 flex justify-between text-[10px] font-bold uppercase tracking-widest text-zinc-500">
            <span>Level</span>
            <span className={status.color}>{score}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-black/40">
            <div 
              className={cn("h-full transition-all duration-1000 ease-out", 
                score <= 30 ? "bg-emerald-500" : score <= 70 ? "bg-amber-500" : "bg-red-500"
              )}
              style={{ width: `${score}%` }}
            />
          </div>
        </div>
      </div>

      {/* Reasoning Section */}
      <div className="mt-4 border-t border-white/5 pt-4">
        <p className="text-sm leading-relaxed text-zinc-300">
          <span className="font-semibold text-zinc-100 italic mr-1">Analysis:</span>
          {reasoning}
        </p>
      </div>
    </div>
  );
}
