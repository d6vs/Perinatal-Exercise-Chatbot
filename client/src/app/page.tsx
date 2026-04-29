"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Bookmark, Leaf, ShieldAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { fetchBookMeta } from "@/services/search";
import type { BookMeta } from "@/types/search";

// ─── Default metadata shown while the /meta call is in flight ────────────────

const FALLBACK_META: BookMeta = {
  title: "The Perinatal Exercise Specialist",
  authors: ["Dr Marlize De Vivo", "Prof Dane Vishnubala"],
  references: [
    "De Vivo, M. & Vishnubala, D. (Eds.). (Forthcoming). The Perinatal Exercise Specialist: Evidence, Practice and Applied Skills. Routledge Book Proposal.",
    "Regulated Qualifications Framework (RQF) & Framework for Higher Education Qualifications (FHEQ) Standards.",
    "Active Pregnancy Foundation Principles and UK Educational Frameworks.",
  ],
  disclaimer:
    "This Knowledge Companion retrieves content directly from the indexed textbook. Answers are for educational use only and do not replace clinical judgement.",
  namespace: "",
};

export default function LandingPage() {
  const [meta, setMeta] = useState<BookMeta>(FALLBACK_META);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchBookMeta()
      .then((m) => {
        if (!cancelled) {
          setMeta(m);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      {/* ── Top bar ── */}
      <motion.nav
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex h-12 items-center justify-between border-b border-border bg-background/90 px-6 backdrop-blur-md lg:px-10"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-foreground">
            <Leaf className="h-3.5 w-3.5 text-background" />
          </div>
          <span className="font-mono text-sm font-bold uppercase tracking-[0.18em]">
            Knowledge Companion
          </span>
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
      </motion.nav>

      {/* ── Centered landing card (mirrors the sketch) ── */}
      <main className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-2xl flex-col items-center justify-center px-6 py-10">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="w-full rounded-2xl border border-border bg-card p-8 shadow-sm sm:p-10"
        >
          <div className="mb-7 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary" />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              Knowledge Companion · v0.1
            </span>
          </div>

          <h1 className="mb-6 font-sans text-3xl font-black leading-tight tracking-tight text-foreground sm:text-4xl">
            Welcome to the Knowledge Companion for{" "}
            <span className="text-primary">{meta.title}</span>.
          </h1>

          {/* Book */}
          <Field icon={<BookOpen className="h-4 w-4" />} label="Book">
            <div className="text-base font-semibold text-foreground">{meta.title}</div>
            {meta.authors.length > 0 && (
              <div className="mt-0.5 text-xs text-muted-foreground">
                {meta.authors.join(" · ")}
              </div>
            )}
          </Field>

          {/* References */}
          <Field
            icon={<BookOpen className="h-4 w-4 rotate-180" />}
            label="References"
          >
            {meta.references.length > 0 ? (
              <ul className="space-y-1.5">
                {meta.references.map((ref, i) => (
                  <li
                    key={i}
                    className="flex gap-2 text-xs leading-relaxed text-muted-foreground"
                  >
                    <span className="mt-0.5 shrink-0 font-mono text-muted-foreground/60">
                      [{i + 1}]
                    </span>
                    <span>{ref}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">
                No additional references configured.
              </p>
            )}
          </Field>

          {/* Disclaimer */}
          <Field
            icon={<ShieldAlert className="h-4 w-4" />}
            label="Disclaimer"
            last
          >
            <p className="text-xs leading-relaxed text-muted-foreground">
              {meta.disclaimer}
            </p>
          </Field>

          {/* GO */}
          <div className="mt-8 flex items-center justify-between gap-4">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              {loaded ? "Knowledge base ready" : "Loading knowledge base…"}
            </span>
            <Link href="/chat">
              <Button
                size="lg"
                className="gap-2 px-8 text-sm font-semibold"
                aria-label="Go to search"
              >
                GO
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </motion.section>

        <p className="mt-6 text-center text-[11px] text-muted-foreground">
          Ask free-text questions and get passages extracted directly from the
          book, with chapter and page references on every result.
        </p>
      </main>
    </div>
  );
}

// ─── Labelled field ──────────────────────────────────────────────────────────

function Field({
  icon,
  label,
  children,
  last,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
  last?: boolean;
}) {
  return (
    <div
      className={
        "border-t border-border py-5" + (last ? " pb-0" : "")
      }
    >
      <div className="mb-2 flex items-center gap-1.5">
        <span className="text-muted-foreground">{icon}</span>
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          {label}
        </span>
      </div>
      {children}
    </div>
  );
}
