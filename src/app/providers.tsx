"use client";

import { ReactNode } from "react";
import { AuthProvider } from "@/contexts/AuthContext";
import { AnalysisProvider } from "@/lib/AnalysisContext";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <AnalysisProvider>{children}</AnalysisProvider>
    </AuthProvider>
  );
}
