"use client";

import { useState } from "react";
import { Link2, ExternalLink, ChevronDown, ChevronUp, SearchCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";

interface LinkQualityCardProps {
  quality: string;
  links: string[];
}

export function LinkQualityCard({ quality, links }: LinkQualityCardProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Card className="border-zinc-800 bg-zinc-950/80">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-zinc-100">
          <SearchCheck className="h-5 w-5 text-emerald-500" />
          Link & Reference Quality
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm leading-relaxed text-zinc-300">
          {quality}
        </p>

        {links.length > 0 && (
          <div className="space-y-2">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="flex w-full items-center justify-between rounded-lg bg-zinc-900 border border-zinc-800 px-4 py-2.5 text-xs font-semibold text-zinc-400 hover:bg-zinc-800 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4" />
                Detected Outbound Links ({links.length})
              </div>
              {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            <AnimatePresence>
              {isOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="grid gap-2 pt-2">
                    {links.map((link, idx) => (
                      <a
                        key={idx}
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between rounded-lg border border-zinc-800/50 bg-zinc-900/30 px-3 py-2 text-[10px] text-zinc-500 hover:border-emerald-500/30 hover:text-emerald-400 transition-all hover:bg-emerald-500/5 group"
                      >
                        <span className="truncate pr-4 max-w-[90%] font-mono">
                          {link}
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </a>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
