"use client";

import { ReactNode } from "react";
import { AnalysisProvider } from "@/lib/AnalysisContext";

export function Providers({ children }: { children: ReactNode }) {
  return <AnalysisProvider>{children}</AnalysisProvider>;
}
