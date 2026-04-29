"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Bookmark, Leaf, Search as SearchIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

// Example prompts the user can click on to prefill the input
const EXAMPLES = [
  "What are the Nutrition and Dietary Considerations Across the Perinatal Period?",
  "What are the Exercise Testing and Functional Assessments During Pregnancy?",
  "Describe Professional Standards, Ethics and Governance in Perinatal Exercise Practice.",
  "What are the Psychosocial and Behavioural Factors in Pregnancy?",
];

export default function QueryPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function submit(value?: string) {
    const q = (value ?? query).trim();
    if (!q || submitting) return;
    setSubmitting(true);
    router.push(`/results?q=${encodeURIComponent(q)}`);
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* ── Header ── */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Link href="/">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1.5 px-2 font-mono text-[11px] text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </Button>
          </Link>
          <div className="h-4 w-px bg-border" />
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-foreground">
              <Leaf className="h-3.5 w-3.5 text-background" />
            </div>
            <span className="font-mono text-sm font-bold uppercase tracking-[0.16em] text-foreground">
              Knowledge Companion
            </span>
          </div>
        </div>
        <Link href="/saved">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 font-mono text-[11px] uppercase tracking-wider"
          >
            <Bookmark className="h-3.5 w-3.5" />
            Saved
          </Button>
        </Link>
      </header>

      {/* ── Centered query form ── */}
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-10">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-2xl rounded-2xl border border-border bg-card p-8 shadow-sm sm:p-10"
        >
          <div className="mb-6 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary" />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              Query · free text
            </span>
          </div>

          <h1 className="mb-6 font-sans text-2xl font-black leading-tight tracking-tight text-foreground sm:text-3xl">
            What content are you looking for?
          </h1>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
            className="space-y-4"
          >
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              rows={3}
              autoFocus
              placeholder="e.g. What are the exercise guidelines in the third trimester?"
              className="w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-base leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-foreground/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />

            <div className="flex items-center justify-between gap-4">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Enter to search · Shift+Enter for new line
              </span>
              <Button
                type="submit"
                size="lg"
                disabled={!query.trim() || submitting}
                className="gap-2 px-6"
                aria-label="Run search"
              >
                <SearchIcon className="h-4 w-4" />
                Search
              </Button>
            </div>
          </form>

          <div className="mt-8 border-t border-border pt-5">
            <p className="mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Try one
            </p>
            <div className="space-y-1.5">
              {EXAMPLES.map((ex) => (
                <motion.button
                  key={ex}
                  type="button"
                  whileHover={{ x: 3 }}
                  onClick={() => {
                    setQuery(ex);
                    submit(ex);
                  }}
                  className="group w-full rounded-lg border border-border bg-background px-4 py-2.5 text-left text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-muted hover:text-foreground"
                >
                  <span className="mr-1.5 text-muted-foreground/50 transition-colors group-hover:text-muted-foreground">
                    →
                  </span>
                  {ex}
                </motion.button>
              ))}
            </div>
          </div>
        </motion.section>
      </main>
    </div>
  );
}
