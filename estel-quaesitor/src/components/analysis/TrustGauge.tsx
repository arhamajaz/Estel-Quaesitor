import { cn } from "@/lib/utils";

interface TrustGaugeProps {
  score: number;
  className?: string;
}

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score)));
}

function scoreColor(score: number): string {
  if (score <= 30) {
    return "#ff5a5f";
  }
  if (score <= 70) {
    return "#fbbf24";
  }
  return "#1ed760";
}

export function TrustGauge({ score, className }: TrustGaugeProps) {
  const safeScore = clampScore(score);
  const size = 220;
  const strokeWidth = 16;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (safeScore / 100) * circumference;
  const color = scoreColor(safeScore);

  return (
    <div className={cn("relative flex items-center justify-center", className)}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${progress} ${circumference - progress}`}
          className="transition-all duration-700 ease-out"
        />
      </svg>

      <div className="absolute flex flex-col items-center">
        <span className="text-5xl font-semibold tracking-tight" style={{ color }}>
          {safeScore}
        </span>
        <span className="text-xs uppercase tracking-[0.18em] text-zinc-400">Trust Score</span>
      </div>
    </div>
  );
}
