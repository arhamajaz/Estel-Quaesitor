"use client";

import { User, Calendar, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface SourceTrustCardProps {
  score: number;
  domainAnalysis: string;
  author?: string | null;
  publishDate?: string | null;
}

export function SourceTrustCard({ score, domainAnalysis, author, publishDate }: SourceTrustCardProps) {
  const getScoreColor = (s: number) => {
    if (s >= 70) return "text-emerald-400 stroke-emerald-400";
    if (s >= 40) return "text-amber-400 stroke-amber-400";
    return "text-red-400 stroke-red-400";
  };

  const colorClass = getScoreColor(score);

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 transition-all hover:bg-zinc-900/80">
      <div className="mb-4 flex items-center justify-between">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Source & Author Trust
        </h4>
        <div className="flex items-center gap-1 text-[10px] font-bold text-zinc-400">
          <Info className="h-3.5 w-3.5" />
          Reliability Metric
        </div>
      </div>

      <div className="flex items-start gap-6">
        {/* Trust Score Ring */}
        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
          <svg className="h-full w-full rotate-[-90deg]" viewBox="0 0 36 36">
            <path
              className="stroke-zinc-800"
              strokeWidth="3.5"
              fill="none"
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
            <path
              className={cn("transition-all duration-1000 ease-out", colorClass.split(" ")[1])}
              strokeWidth="3.5"
              strokeDasharray={`${score}, 100`}
              strokeLinecap="round"
              fill="none"
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
          </svg>
          <div className="absolute flex flex-col items-center justify-center text-center">
            <span className={cn("text-xl font-bold leading-none", colorClass.split(" ")[0])}>
              {score}%
            </span>
            <span className="text-[8px] font-medium text-zinc-500 uppercase">Trust</span>
          </div>
        </div>

        {/* Metadata & Analysis */}
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {author && (
              <div className="flex items-center gap-1.5 rounded-full bg-zinc-800 px-2.5 py-1 text-[10px] font-medium text-zinc-300">
                <User className="h-3 w-3" />
                {author}
              </div>
            )}
            {publishDate && (
              <div className="flex items-center gap-1.5 rounded-full bg-zinc-800 px-2.5 py-1 text-[10px] font-medium text-zinc-300">
                <Calendar className="h-3 w-3" />
                {new Date(publishDate).toLocaleDateString() || publishDate}
              </div>
            )}
          </div>
          
          <p className="text-xs leading-relaxed text-zinc-400">
            {domainAnalysis}
          </p>
        </div>
      </div>
    </div>
  );
}
