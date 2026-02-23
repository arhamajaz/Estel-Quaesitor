import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { ShieldAlert, BookOpen, BrainCircuit, Activity } from "lucide-react";

const features = [
  {
    title: "Credibility Scoring",
    description: "Get an instant trustworthiness score (0-100) based on AI analysis of sources and content patterns.",
    icon: Activity,
  },
  {
    title: "Fact Verification",
    description: "Cross-reference claims with verified global fact-checking databases to debunk misinformation.",
    icon: ShieldAlert,
  },
  {
    title: "Bias Detection",
    description: "Identify political leanings and emotional manipulation in the text.",
    icon: BrainCircuit,
  },
  {
    title: "Learning Tools",
    description: "Turn verified facts into flashcards and quizzes to retain the truth.",
    icon: BookOpen,
  },
];

export function FeatureCards() {
  return (
    <section className="container py-8 md:py-12 lg:py-24">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {features.map((feature) => (
          <Card key={feature.title} className="bg-card/50 border-secondary/50 backdrop-blur-sm">
            <CardHeader>
              <feature.icon className="h-10 w-10 text-primary mb-2" />
              <CardTitle>{feature.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>{feature.description}</CardDescription>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
