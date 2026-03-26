"use client";

import { ShieldAlert, ShieldCheck, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface DomainReputationBadgeProps {
  domainAge?: string | null;
  isFlagged: boolean;
}

export function DomainReputationBadge({ domainAge, isFlagged }: DomainReputationBadgeProps) {
  if (isFlagged) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-500 animate-pulse">
        <ShieldAlert className="h-6 w-6 shrink-0" />
        <div>
          <h5 className="text-sm font-bold uppercase tracking-wider">Critical Warning</h5>
          <p className="text-xs font-semibold leading-relaxed">
            This domain is currently flagged by Google Safe Browsing for malware, phishing, or unwanted software. Proceed with extreme caution.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-4 py-2">
      <div className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-3 py-1.5 text-xs font-medium text-emerald-400">
        <ShieldCheck className="h-4 w-4" />
        Trustworthy Connection
      </div>
      
      {domainAge && (
        <div className="flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-400">
          <Clock className="h-4 w-4" />
          Established: {domainAge}
        </div>
      )}
    </div>
  );
}
