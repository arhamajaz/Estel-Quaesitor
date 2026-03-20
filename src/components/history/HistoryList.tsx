"use client";

import { useEffect, useState } from "react";
import { Clock3, ExternalLink, RefreshCw } from "lucide-react";
import { analysisApi, toApiError } from "@/services/api";
import type { HistoryItem } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface HistoryListProps {
  limit?: number;
}

function scoreClasses(score: number): string {
  if (score <= 30) {
    return "text-red-400 bg-red-500/10 border-red-500/30";
  }
  if (score <= 70) {
    return "text-amber-300 bg-amber-500/10 border-amber-500/30";
  }
  return "text-emerald-300 bg-emerald-500/10 border-emerald-500/30";
}

export function HistoryList({ limit = 10 }: HistoryListProps) {
  const [reports, setReports] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await analysisApi.getHistory(limit);
      setReports(response.reports);
    } catch (error) {
      const apiError = toApiError(error);
      setError(apiError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limit]);

  return (
    <Card className="border-zinc-800 bg-zinc-950/70">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base text-zinc-100">Recent Analysis History</CardTitle>
        <Button
          variant="ghost"
          size="icon"
          onClick={fetchHistory}
          disabled={loading}
          aria-label="Refresh history"
          className="text-zinc-300 hover:text-zinc-100"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading && <p className="text-sm text-zinc-400">Loading history...</p>}
        {error && <p className="text-sm text-red-400">{error}</p>}
        {!loading && !error && reports.length === 0 && (
          <p className="text-sm text-zinc-500">No saved analyses yet.</p>
        )}
        {!loading &&
          !error &&
          reports.map((report) => (
            <article
              key={report.id}
              className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-3"
            >
              <div className="mb-2 flex items-center justify-between gap-3">
                <span
                  className={`rounded-full border px-2 py-0.5 text-xs font-medium ${scoreClasses(
                    report.final_trust_score
                  )}`}
                >
                  Score {report.final_trust_score}
                </span>
                <span className="text-xs text-zinc-500">{report.category}</span>
              </div>

              <div className="space-y-1 text-xs text-zinc-400">
                <p className="line-clamp-1 flex items-center gap-1">
                  <ExternalLink className="h-3.5 w-3.5" />
                  {report.url ?? `Text hash: ${report.text_hash ?? "unknown"}`}
                </p>
                <p className="flex items-center gap-1">
                  <Clock3 className="h-3.5 w-3.5" />
                  {new Date(report.created_at).toLocaleString()}
                </p>
              </div>
            </article>
          ))}
      </CardContent>
    </Card>
  );
}
