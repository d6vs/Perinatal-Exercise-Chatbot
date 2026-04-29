"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Leaf,
  Loader2,
  RefreshCcw,
  Search as SearchIcon,
  Sparkles,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSearch } from "@/hooks/use-search";
import { runSearch, saveResult } from "@/services/search";
import type { SearchResponse, SearchResult } from "@/types/search";
import { cn } from "@/lib/utils";

// ─── Page wrapper (Suspense boundary for useSearchParams) ────────────────────

export default function ResultsPage() {
  return (
    <Suspense fallback={<FullScreenLoader label="Loading…" />}>
      <ResultsView />
    </Suspense>
  );
}

// ─── Main view ───────────────────────────────────────────────────────────────

function ResultsView() {
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get("q") ?? "";

  const { data, isLoading, error, refetch } = useSearch(q || null);

  // Currently displayed result index (0-based)
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    setIdx(0);
  }, [data]);

  // AI summary — auto-generated when results arrive
  const [summary, setSummary] = useState<string | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  async function loadSummary(question: string) {
    if (!question || summaryLoading) return;
    setSummaryLoading(true);
    setSummaryError(null);
    setSummary(null);
    try {
      const res: SearchResponse = await runSearch(question, { summarise: true });
      setSummary(res.summary ?? "No summary returned.");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : (err as { message?: string })?.message ?? "Failed to build summary.";
      setSummaryError(message);
    } finally {
      setSummaryLoading(false);
    }
  }

  // Auto-trigger summary when we get results
  useEffect(() => {
    if (data?.is_in_domain && data.results.length > 0 && !summary && !summaryLoading) {
      loadSummary(q);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // Keyboard shortcuts for prev/next
  useEffect(() => {
    if (!data?.results?.length) return;
    const total = data.results.length;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) {
        return;
      }
      if (e.key === "ArrowRight") setIdx((i) => Math.min(i + 1, total - 1));
      else if (e.key === "ArrowLeft") setIdx((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [data?.results?.length]);

  // ── States ────────────────────────────────────────────────────────────────
  if (!q) {
    return <EmptyQueryGuard />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Header query={q} onNewSearch={() => router.push("/chat")} />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8">
        {/* The query echo */}
        <QueryEcho q={q} />

        {isLoading ? (
          <InlineLoader />
        ) : error ? (
          <ErrorBlock message={error} onRetry={refetch} />
        ) : !data ? null : !data.is_in_domain ? (
          <OutOfScopeBlock onNewSearch={() => router.push("/chat")} />
        ) : data.results.length === 0 ? (
          <NoResultsBlock onNewSearch={() => router.push("/chat")} />
        ) : (
          <>
            {/* AI summary — auto-generated */}
            <SummaryBlock
              summary={summary}
              loading={summaryLoading}
              error={summaryError}
            />

            {/* Matched Sources List */}
            <SourcesList question={q} results={data.results} />
          </>
        )}
      </main>
    </div>
  );
}

// ─── Header ──────────────────────────────────────────────────────────────────

function Header({
  query,
  onNewSearch,
}: {
  query: string;
  onNewSearch: () => void;
}) {
  return (
    <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-md">
      <div className="flex min-w-0 items-center gap-3">
        <Link href="/chat">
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

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={onNewSearch}
          title="New search"
          className="gap-1.5 font-mono text-[11px] uppercase tracking-wider"
        >
          <SearchIcon className="h-3.5 w-3.5" />
          New search
        </Button>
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
      </div>
    </header>
  );
}

// ─── Query echo ──────────────────────────────────────────────────────────────

function QueryEcho({ q }: { q: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mb-4 rounded-lg border border-border bg-muted/40 px-4 py-3"
    >
      <div className="mb-1 flex items-center gap-1.5">
        <SearchIcon className="h-3 w-3 text-muted-foreground" />
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          Query
        </span>
      </div>
      <p className="text-sm leading-relaxed text-foreground">{q}</p>
    </motion.div>
  );
}

// ─── AI summary block ────────────────────────────────────────────────────────

function SummaryBlock({
  summary,
  loading,
  error,
}: {
  summary: string | null;
  loading: boolean;
  error: string | null;
}) {
  // Always render — shows spinner while loading
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mb-5 rounded-xl border border-border bg-card p-5"
    >
      <div className="mb-3 flex items-center gap-1.5">
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          AI Answer
        </span>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Generating answer from the book…
        </div>
      )}
      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
      {summary && (
        <div className="prose prose-sm max-w-none text-foreground [&_h2]:mt-5 [&_h2]:mb-2.5 [&_h2]:text-[15px] [&_h2]:font-bold [&_h2]:text-foreground [&_h2]:border-b [&_h2]:border-border/60 [&_h2]:pb-1.5 [&_h3]:mt-3 [&_h3]:text-sm [&_h3]:font-semibold [&_li]:text-sm [&_li]:mb-1.5 [&_ol]:pl-5 [&_p]:text-sm [&_p]:leading-relaxed [&_p]:mb-3 [&_ul]:pl-5 [&_strong]:font-semibold [&_strong]:text-foreground">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{summary}</ReactMarkdown>
        </div>
      )}
    </motion.div>
  );
}

// ─── Sources List (replaces the bulky raw-text ResultCard) ─────────────────

function SourcesList({
  question,
  results,
}: {
  question: string;
  results: SearchResult[];
}) {
  return (
    <section className="mt-8">
      <div className="mb-4 flex items-center gap-2">
        <BookOpen className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-foreground">
          Matched Sections from the Book
        </h3>
      </div>
      <div className="space-y-3">
        {results.map((r, i) => {
          const matchPct = r.score ? `${(r.score * 100).toFixed(0)}% match` : null;

          return (
            <motion.div
              key={r.source_id + i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
              className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-primary/10 font-mono text-[10px] font-bold text-primary">
                    {i + 1}
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground">
                    {r.book_title || "Textbook"}
                  </span>
                  {matchPct && (
                    <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[9px] font-semibold text-muted-foreground">
                      {matchPct}
                    </span>
                  )}
                </div>

                <div className="mt-1">
                  <p className="text-sm font-semibold text-foreground leading-snug">
                    {r.chapter || r.subsection || r.book_title}
                  </p>
                  {r.page && (
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      Page {r.page}
                    </p>
                  )}
                </div>
              </div>

              <div className="shrink-0 sm:w-[140px]">
                <SaveButton question={question} result={r} />
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

function SaveButton({
  question,
  result,
}: {
  question: string;
  result: SearchResult;
}) {
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle"
  );

  async function save() {
    if (status === "saving" || status === "saved") return;
    setStatus("saving");
    try {
      await saveResult(question, result);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  return (
    <Button
      size="sm"
      variant={status === "saved" ? "outline" : "default"}
      onClick={save}
      disabled={status === "saving" || status === "saved"}
      className="w-full gap-2"
    >
      {status === "saved" ? (
        <>
          <Check className="h-3.5 w-3.5" />
          Saved
        </>
      ) : status === "saving" ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Saving…
        </>
      ) : status === "error" ? (
        <>
          <RefreshCcw className="h-3.5 w-3.5" />
          Retry save
        </>
      ) : (
        <>
          <Bookmark className="h-3.5 w-3.5" />
          Save
        </>
      )}
    </Button>
  );
}

// ─── Pager dots removed (no longer paginating) ─────────────────────────

// ─── Loader / error / empty states ───────────────────────────────────────────

function InlineLoader() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card p-10">
      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
        Searching the book…
      </p>
    </div>
  );
}

function FullScreenLoader({ label }: { label: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span className="text-sm">{label}</span>
      </div>
    </div>
  );
}

function ErrorBlock({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-6">
      <h2 className="mb-1 text-sm font-semibold text-destructive">
        Search failed
      </h2>
      <p className="mb-4 text-xs text-destructive">{message}</p>
      <Button size="sm" variant="outline" onClick={onRetry} className="gap-1.5">
        <RefreshCcw className="h-3.5 w-3.5" />
        Retry
      </Button>
    </div>
  );
}

function OutOfScopeBlock({ onNewSearch }: { onNewSearch: () => void }) {
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <Badge variant="secondary" className="mb-3">
        Out of scope
      </Badge>
      <h2 className="mb-1 text-base font-semibold text-foreground">
        Your question doesn&apos;t match the indexed book.
      </h2>
      <p className="mb-4 text-sm text-muted-foreground">
        This Knowledge Companion is limited to the content of the uploaded textbook.
        Try rephrasing your question or asking about a topic the book covers.
      </p>
      <Button size="sm" onClick={onNewSearch} className="gap-1.5">
        <SearchIcon className="h-3.5 w-3.5" />
        Try a new question
      </Button>
    </div>
  );
}

function NoResultsBlock({ onNewSearch }: { onNewSearch: () => void }) {
  return (
    <div className="rounded-xl border border-border bg-card p-6 text-center">
      <h2 className="mb-1 text-base font-semibold text-foreground">
        No passages found.
      </h2>
      <p className="mb-4 text-sm text-muted-foreground">
        The retriever couldn&apos;t surface matching content. Try rephrasing your query.
      </p>
      <Button size="sm" onClick={onNewSearch} className="gap-1.5">
        <SearchIcon className="h-3.5 w-3.5" />
        New search
      </Button>
    </div>
  );
}

function EmptyQueryGuard() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="max-w-sm rounded-xl border border-border bg-card p-6 text-center">
        <h1 className="mb-1 text-base font-semibold text-foreground">
          No query provided.
        </h1>
        <p className="mb-4 text-sm text-muted-foreground">
          Go back to the search screen and ask what you&apos;re looking for.
        </p>
        <Link href="/chat">
          <Button size="sm" className="gap-1.5">
            <SearchIcon className="h-3.5 w-3.5" />
            Go to search
          </Button>
        </Link>
      </div>
    </div>
  );
}
