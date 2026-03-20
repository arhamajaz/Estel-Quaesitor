import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, AlertCircle, XCircle } from "lucide-react";

interface QualityMetric {
  name: string;
  status: "good" | "fair" | "poor";
  description: string;
}

interface ContentQualityAnalysisProps {
  grammarScore: number;
  structureScore: number;
  citationScore: number;
  metrics: QualityMetric[];
  overallQuality: "Excellent" | "Good" | "Fair" | "Poor";
}

export function ContentQualityAnalysis({
  grammarScore,
  structureScore,
  citationScore,
  metrics,
  overallQuality,
}: ContentQualityAnalysisProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "good":
        return <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />;
      case "fair":
        return <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />;
      case "poor":
        return <XCircle className="h-5 w-5 text-red-600 dark:text-red-400" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "good":
        return "text-green-600 dark:text-green-400";
      case "fair":
        return "text-yellow-600 dark:text-yellow-400";
      case "poor":
        return "text-red-600 dark:text-red-400";
      default:
        return "";
    }
  };

  const getQualityColor = (quality: string) => {
    switch (quality) {
      case "Excellent":
        return "border-green-200/50 dark:border-green-900/50 bg-gradient-to-br from-green-50/50 to-green-50/20 dark:from-green-950/20 dark:to-green-950/10";
      case "Good":
        return "border-blue-200/50 dark:border-blue-900/50 bg-gradient-to-br from-blue-50/50 to-blue-50/20 dark:from-blue-950/20 dark:to-blue-950/10";
      case "Fair":
        return "border-yellow-200/50 dark:border-yellow-900/50 bg-gradient-to-br from-yellow-50/50 to-yellow-50/20 dark:from-yellow-950/20 dark:to-yellow-950/10";
      case "Poor":
        return "border-red-200/50 dark:border-red-900/50 bg-gradient-to-br from-red-50/50 to-red-50/20 dark:from-red-950/20 dark:to-red-950/10";
      default:
        return "";
    }
  };

  return (
    <Card className={getQualityColor(overallQuality)}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span className="text-xl">✨</span>
          Content Quality Analysis
        </CardTitle>
        <p className="text-sm text-muted-foreground mt-2">
          Evaluates grammar, structure, and citations to assess reliability
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Overall Quality Score */}
        <div className="bg-background/50 rounded-lg p-4 border border-border/50">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-muted-foreground">Overall Quality</span>
            <span className={`text-lg font-bold ${getStatusColor(overallQuality.toLowerCase())}`}>
              {overallQuality}
            </span>
          </div>
        </div>

        {/* Individual Metrics */}
        <div className="grid gap-4 md:grid-cols-3">
          {/* Grammar Score */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Grammar</label>
              <span className="text-sm font-semibold">{grammarScore}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full transition-all"
                style={{ width: `${grammarScore}%` }}
              />
            </div>
          </div>

          {/* Structure Score */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Structure</label>
              <span className="text-sm font-semibold">{structureScore}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-purple-600 dark:bg-purple-500 h-2 rounded-full transition-all"
                style={{ width: `${structureScore}%` }}
              />
            </div>
          </div>

          {/* Citation Score */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Citations</label>
              <span className="text-sm font-semibold">{citationScore}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-orange-600 dark:bg-orange-500 h-2 rounded-full transition-all"
                style={{ width: `${citationScore}%` }}
              />
            </div>
          </div>
        </div>

        {/* Detailed Metrics */}
        <div className="space-y-3 border-t border-border/50 pt-4">
          {metrics.map((metric, index) => (
            <div key={index} className="flex items-start gap-3">
              <div className="mt-0.5">{getStatusIcon(metric.status)}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="font-medium text-sm">{metric.name}</h4>
                  <span className={`text-xs font-semibold uppercase tracking-wider ${getStatusColor(metric.status)}`}>
                    {metric.status}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">{metric.description}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}