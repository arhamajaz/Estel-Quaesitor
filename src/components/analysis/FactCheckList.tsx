import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Check, X, AlertTriangle } from "lucide-react";


interface FactCheck {
  claim: string;
  verdict: "True" | "False" | "Misleading" | "Unverified";
  source?: string;
}

interface FactCheckListProps {
  facts: FactCheck[];
}

export function FactCheckList({ facts }: FactCheckListProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Fact Verification</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {facts.map((fact, index) => (
          <div key={index} className="flex items-start space-x-3 border-b pb-3 last:border-0 last:pb-0 border-border/40">
            <div className="mt-1">
              {fact.verdict === "True" && <Check className="h-5 w-5 text-green-500" />}
              {fact.verdict === "False" && <X className="h-5 w-5 text-red-500" />}
              {(fact.verdict === "Misleading" || fact.verdict === "Unverified") && (
                <AlertTriangle className="h-5 w-5 text-yellow-500" />
              )}
            </div>
            <div>
              <p className="font-medium leading-tight">{fact.claim}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className={`text-xs px-2 py-0.5 rounded-full border ${fact.verdict === "True" ? "bg-green-500/10 text-green-500 border-green-500/20" :
                  fact.verdict === "False" ? "bg-red-500/10 text-red-500 border-red-500/20" :
                    "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"
                  }`}>
                  {fact.verdict}
                </span>
                {fact.source && <span className="text-xs text-muted-foreground">Source: {fact.source}</span>}
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
