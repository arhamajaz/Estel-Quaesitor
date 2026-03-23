import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Shield, ShieldAlert, ShieldCheck } from "lucide-react";

interface SourceAnalysisProps {
  domain: string;
  trustLevel: "High" | "Medium" | "Low";
  notes: string;
}

export function SourceAnalysis({ domain, trustLevel, notes }: SourceAnalysisProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Source Analysis</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center space-x-4">
          <div className="p-3 bg-secondary rounded-full">
            {trustLevel === "High" && <ShieldCheck className="h-8 w-8 text-green-500" />}
            {trustLevel === "Medium" && <ShieldAlert className="h-8 w-8 text-yellow-500" />}
            {trustLevel === "Low" && <Shield className="h-8 w-8 text-red-500" />}
          </div>
          <div>
            <h4 className="font-semibold text-lg">{domain}</h4>
            <p className="text-sm font-medium text-muted-foreground">{trustLevel} Trust Level</p>
          </div>
        </div>
        <div className="mt-4 p-3 bg-secondary/30 rounded-md border border-border/50">
          <p className="text-sm italic">&quot;{notes}&quot;</p>
        </div>
      </CardContent>
    </Card>
  );
}
