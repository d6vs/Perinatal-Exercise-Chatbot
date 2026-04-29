"use client";

import { BookOpen, ChevronDown, Hash, FileText } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Citation } from "@/types/chat";

interface CitationsPanelProps {
  citations: Citation[];
}

export function CitationsPanel({ citations }: CitationsPanelProps) {
  const [isOpen, setIsOpen] = useState(true); // open by default

  if (!citations.length) return null;

  return (
    <div className="mt-3 rounded-xl border border-border bg-muted/30 overflow-hidden">
      {/* Toggle header */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-muted/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <BookOpen className="h-3.5 w-3.5 text-primary" />
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
            Sources · {citations.length} chapter{citations.length > 1 ? "s" : ""}
          </span>
        </div>
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </motion.div>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3 pt-1 flex flex-col gap-2">
              {citations.map((c, idx) => {
                // Parse chapter from the src string (e.g. "file.pdf | Chapter 7 | page 12")
                const parts = (c.src || "").split("|").map((p) => p.trim());
                const chapterPart = c.chapter ||
                  parts.find((p) => /chapter/i.test(p)) || "";
                const pagePart = c.page ||
                  (parts.find((p) => /^p(age)?\s*\d/i.test(p)) ?? "");

                // Clean up raw filename if it appears as source
                const rawSource = parts[0] || "Perinatal Exercise Textbook";
                const displaySource = rawSource
                  .replace(/^[a-f0-9]{8}_/i, "") // strip hash prefix
                  .replace(/\.(pdf|docx|txt)$/i, "") // strip extension
                  .trim() || "Perinatal Exercise Textbook";

                const matchPct = c.score !== undefined
                  ? `${(c.score * 100).toFixed(0)}%`
                  : null;

                return (
                  <div
                    key={idx}
                    className="flex items-start gap-3 rounded-lg bg-background border border-border px-3 py-2.5"
                  >
                    {/* Index badge */}
                    <div className="flex-shrink-0 w-5 h-5 rounded-md bg-primary/10 flex items-center justify-center mt-0.5">
                      <span className="font-mono text-[10px] font-bold text-primary">
                        {idx + 1}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      {/* Chapter — most important */}
                      {chapterPart ? (
                        <p className="text-xs font-semibold text-foreground leading-snug">
                          {chapterPart}
                        </p>
                      ) : (
                        <p className="text-xs font-semibold text-foreground leading-snug">
                          {displaySource}
                        </p>
                      )}

                      {/* Page + match score row */}
                      <div className="flex items-center gap-3 flex-wrap">
                        {pagePart && (
                          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                            <Hash className="h-2.5 w-2.5" />
                            Page {pagePart}
                          </span>
                        )}
                        {matchPct && (
                          <span
                            className={cn(
                              "font-mono text-[10px] font-semibold",
                              c.score! > 0.75
                                ? "text-emerald-600"
                                : c.score! > 0.55
                                ? "text-amber-600"
                                : "text-muted-foreground"
                            )}
                          >
                            {matchPct} match
                          </span>
                        )}
                        {!chapterPart && (
                          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                            <FileText className="h-2.5 w-2.5" />
                            {displaySource}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
