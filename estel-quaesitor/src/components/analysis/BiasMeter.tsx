import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface BiasMeterProps {
  bias: "Left" | "Center-Left" | "Center" | "Center-Right" | "Right";
  emotionalTone: string;
}

export function BiasMeter({ bias, emotionalTone }: BiasMeterProps) {
  const positions = {
    "Left": "0%",
    "Center-Left": "25%",
    "Center": "50%",
    "Center-Right": "75%",
    "Right": "100%"
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bias & Tone</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-6">
          <h4 className="text-sm font-medium mb-2">Political Bias</h4>
          <div className="relative h-4 bg-secondary rounded-full w-full">
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 bg-primary rounded-full ring-4 ring-background transition-all duration-1000"
              style={{ left: positions[bias] }}
            />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground mt-1 px-1">
            <span>Left</span>
            <span>Center</span>
            <span>Right</span>
          </div>
          <p className="text-center font-bold mt-2">{bias}</p>
        </div>
        <div>
          <h4 className="text-sm font-medium mb-1">Emotional Tone</h4>
          <div className="p-2 bg-secondary/50 rounded text-center font-medium border border-border/50">
            {emotionalTone}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
