import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { FileText, Lightbulb, Zap, AlertCircle, BookOpen, CheckCircle2, TrendingUp } from "lucide-react";

interface KeyPoint {
  title: string;
  description: string;
  category: "finding" | "claim" | "evidence" | "context" | "impact";
}

interface DetailedSummaryProps {
  headline: string;
  keyTakeaways: string[];
  mainTopics: string[];
  crux: string;
  contentOverview: string;
  relatedConcerns: string[];
  keyPoints?: KeyPoint[];
}

const getCategoryColor = (category: string) => {
  switch (category) {
    case "finding":
      return "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200/50 dark:border-blue-800/50";
    case "claim":
      return "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-200/50 dark:border-purple-800/50";
    case "evidence":
      return "bg-green-500/10 text-green-700 dark:text-green-400 border-green-200/50 dark:border-green-800/50";
    case "context":
      return "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200/50 dark:border-amber-800/50";
    case "impact":
      return "bg-red-500/10 text-red-700 dark:text-red-400 border-red-200/50 dark:border-red-800/50";
    default:
      return "bg-gray-500/10 text-gray-700 dark:text-gray-400 border-gray-200/50 dark:border-gray-800/50";
  }
};

const getCategoryLabel = (category: string) => {
  switch (category) {
    case "finding":
      return "Finding";
    case "claim":
      return "Claim";
    case "evidence":
      return "Evidence";
    case "context":
      return "Context";
    case "impact":
      return "Impact";
    default:
      return "Point";
  }
};

export function DetailedSummaryCard({
  headline,
  keyTakeaways,
  mainTopics,
  crux,
  contentOverview,
  relatedConcerns,
  keyPoints = [],
}: DetailedSummaryProps) {
  return (
    <div className="space-y-4">
      {/* Main Headline */}
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            Article Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <h3 className="text-lg font-semibold leading-relaxed text-foreground">
            {headline}
          </h3>
        </CardContent>
      </Card>

      {/* Crux - The Core Essence */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Zap className="h-5 w-5 text-yellow-500" />
            Crux of the Article
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {crux}
          </p>
        </CardContent>
      </Card>

      {/* Content Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-5 w-5 text-blue-500" />
            Content Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {contentOverview}
          </p>
        </CardContent>
      </Card>

      {/* Comprehensive Key Points (10-15 points) */}
      {keyPoints.length > 0 && (
        <Card className="border-blue-200/50 dark:border-blue-900/50 bg-gradient-to-br from-blue-50/30 to-blue-50/10 dark:from-blue-950/20 dark:to-blue-950/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              Key Information & Details ({keyPoints.length})
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-2">
              Comprehensive breakdown of the article&apos;s main arguments, findings, and implications
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {keyPoints.map((point, index) => (
                <div
                  key={index}
                  className="border-l-4 border-primary/30 pl-4 py-2 hover:bg-background/50 rounded transition-colors"
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className="text-sm font-semibold text-foreground leading-tight flex-1">
                      {index + 1}. {point.title}
                    </h4>
                    <span
                      className={`text-xs font-medium px-2 py-1 rounded-full border whitespace-nowrap ${getCategoryColor(
                        point.category
                      )}`}
                    >
                      {getCategoryLabel(point.category)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {point.description}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Key Takeaways */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lightbulb className="h-5 w-5 text-amber-500" />
            Quick Takeaways ({keyTakeaways.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {keyTakeaways.map((takeaway, index) => (
              <li key={index} className="flex gap-3 text-sm">
                <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                <span className="text-muted-foreground">{takeaway}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Main Topics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-5 w-5 text-violet-500" />
            Main Topics Covered
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {mainTopics.map((topic, index) => (
              <div
                key={index}
                className="px-3 py-1.5 bg-primary/10 text-primary text-xs font-medium rounded-full border border-primary/20 hover:bg-primary/20 transition-colors"
              >
                {topic}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Related Concerns */}
      {relatedConcerns.length > 0 && (
        <Card className="border-red-200/50 bg-red-50/30 dark:border-red-900/50 dark:bg-red-950/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertCircle className="h-5 w-5 text-red-500" />
              Potential Concerns ({relatedConcerns.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {relatedConcerns.map((concern, index) => (
                <li key={index} className="flex gap-3 text-sm">
                  <span className="text-red-500 font-semibold min-w-fit">⚠</span>
                  <span className="text-muted-foreground">{concern}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
