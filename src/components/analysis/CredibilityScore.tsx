import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface CredibilityScoreProps {
  score: number;
}

export function CredibilityScore({ score }: CredibilityScoreProps) {
  let colorClass = "text-red-500";
  if (score >= 70) colorClass = "text-green-500";
  else if (score >= 40) colorClass = "text-yellow-500";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Credibility Score</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center py-6">
        <div className="relative flex h-32 w-32 items-center justify-center rounded-full border-4 border-muted">
          {/* Simple SVG Circle or text */}
          <div className={cn("absolute inset-0 flex items-center justify-center rounded-full border-4 border-transparent", colorClass)} style={{
            borderTopColor: "currentColor",
            borderRightColor: score > 50 ? "currentColor" : "transparent",
            borderBottomColor: score > 75 ? "currentColor" : "transparent",
            borderLeftColor: score > 25 ? "currentColor" : "transparent",
            transform: "rotate(-45deg)"
          }}></div>
          <span className={cn("text-4xl font-bold", colorClass)}>{score}</span>
        </div>
        <p className="mt-4 text-center text-muted-foreground">
          {score >= 70 ? "High Trust" : score >= 40 ? "Questionable" : "Low Trust"}
        </p>
      </CardContent>
    </Card>
  );
}
