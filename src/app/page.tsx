import { Hero } from "@/components/home/Hero";
import { FeatureCards } from "@/components/home/FeatureCards";

export default function Home() {
  return (
    <div className="flex flex-col min-h-[calc(100vh-3.5rem)]">
      <Hero />
      <FeatureCards />
    </div>
  );
}
