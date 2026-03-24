"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service if available
    console.error("Global error caught by error.tsx:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 p-6 text-zinc-100">
      <div className="w-full max-w-2xl rounded-lg border border-red-500/30 bg-red-950/20 p-6 shadow-xl backdrop-blur-md">
        <div className="mb-6 flex items-center gap-3 border-b border-red-500/20 pb-4">
          <span className="text-2xl">⚠️</span>
          <h2 className="text-xl font-semibold text-red-400">Client-Side Exception Caught</h2>
        </div>

        <div className="mb-6 flex flex-col gap-4">
          <div className="rounded-md border border-zinc-800 bg-zinc-900/50">
            <div className="border-b border-zinc-800 bg-zinc-900 px-4 py-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Error Message</h3>
            </div>
            <div className="p-4">
              <p className="font-mono text-sm text-red-300 break-words">
                {error.message || "An unknown rendering error occurred."}
              </p>
            </div>
          </div>

          {error.stack && (
            <div className="rounded-md border border-zinc-800 bg-zinc-900/50">
              <div className="border-b border-zinc-800 bg-zinc-900 px-4 py-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Stack Trace</h3>
              </div>
              <div className="p-4 overflow-x-auto">
                <pre className="font-mono text-xs text-zinc-500 leading-relaxed">
                  {error.stack}
                </pre>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button
            onClick={() => reset()}
            className="rounded-md bg-red-500/20 px-6 py-2.5 text-sm font-medium text-red-300 transition-colors hover:bg-red-500/30 focus:outline-none focus:ring-2 focus:ring-red-500/50"
          >
            Attempt Recovery (Reset)
          </button>
        </div>
      </div>
    </div>
  );
}
