"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Leaf,
  Loader2,
  RefreshCcw,
  Search as SearchIcon,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { deleteSaved, listSaved } from "@/services/search";
import type { SavedItem } from "@/types/search";
import { cn } from "@/lib/utils";

export default function SavedPage() {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listSaved();
      setItems(res.items);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : (err as { message?: string })?.message ?? "Failed to load saved searches.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function remove(id: string) {
    const prev = items;
    setItems(items.filter((i) => i.id !== id));
    try {
      await deleteSaved(id);
    } catch {
      setItems(prev); // revert on failure
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Header */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Link href="/">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1.5 px-2 font-mono text-[11px] text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </Button>
          </Link>
          <div className="h-4 w-px bg-border" />
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-foreground">
              <Leaf className="h-3.5 w-3.5 text-background" />
            </div>
            <span className="font-mono text-sm font-bold uppercase tracking-[0.16em] text-foreground">
              Saved Searches
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={load}
            className="gap-1.5 font-mono text-[11px] uppercase tracking-wider"
            title="Refresh"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Link href="/chat">
            <Button
              size="sm"
              className="gap-1.5 font-mono text-[11px] uppercase tracking-wider"
            >
              <SearchIcon className="h-3.5 w-3.5" />
              New search
            </Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="font-sans text-xl font-black tracking-tight text-foreground">
              Your saved results
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {loading
                ? "Loading…"
                : items.length === 0
                  ? "Nothing saved yet. Run a search and hit the Save button on a result."
                  : `${items.length} saved ${items.length === 1 ? "item" : "items"}.`}
            </p>
          </div>
          <Bookmark className="h-5 w-5 text-muted-foreground" />
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card p-10 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">Loading…</span>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-6">
            <p className="mb-3 text-sm text-destructive">{error}</p>
            <Button size="sm" variant="outline" onClick={load}>
              Retry
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-background p-10 text-center">
            <Bookmark className="mx-auto mb-3 h-6 w-6 text-muted-foreground" />
            <p className="mb-4 text-sm text-muted-foreground">
              Your saved passages will appear here.
            </p>
            <Link href="/chat">
              <Button size="sm" className="gap-1.5">
                <SearchIcon className="h-3.5 w-3.5" />
                Start a search
              </Button>
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            <AnimatePresence initial={false}>
              {items.map((it) => (
                <SavedCard key={it.id} item={it} onDelete={() => remove(it.id)} />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </main>
    </div>
  );
}

// ─── Card ────────────────────────────────────────────────────────────────────

function SavedCard({
  item,
  onDelete,
}: {
  item: SavedItem;
  onDelete: () => void;
}) {
  const r = item.result;
  const meta = [
    r.page ? `p.${r.page}` : null,
    r.chapter,
    r.subsection,
  ].filter(Boolean) as string[];

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.2 }}
      className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="flex items-start justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="mb-0.5 flex items-center gap-1.5">
            <SearchIcon className="h-3 w-3 text-muted-foreground" />
            <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              Query
            </span>
          </div>
          <p className="truncate text-sm font-medium text-foreground">
            {item.question}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onDelete}
          title="Remove"
          aria-label="Remove saved item"
        >
          <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
        </Button>
      </div>

      <div className="p-4">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          {meta.length > 0 ? (
            meta.map((m, i) => (
              <Badge
                key={i}
                variant="secondary"
                className="h-5 gap-1 px-2 font-mono text-[10px]"
              >
                <BookOpen className="h-2.5 w-2.5" />
                {m}
              </Badge>
            ))
          ) : (
            <Badge variant="secondary" className="h-5 px-2 font-mono text-[10px]">
              No metadata
            </Badge>
          )}
          <span className="ml-auto font-mono text-[10px] text-muted-foreground">
            {new Date(item.saved_at).toLocaleString()}
          </span>
        </div>
        <p className={cn("whitespace-pre-wrap text-sm leading-relaxed text-foreground")}>
          {r.text}
        </p>
        {r.book_title && (
          <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Source · {r.book_title}
          </p>
        )}
      </div>
    </motion.li>
  );
}
