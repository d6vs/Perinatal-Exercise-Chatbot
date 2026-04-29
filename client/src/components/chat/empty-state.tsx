"use client";

import { motion } from "framer-motion";
import { Leaf } from "lucide-react";
import { Typewriter } from "@/components/effects/typewriter";

const TYPEWRITER_WORDS = [
  "What are the exercise contraindications?",
  "Explain trimester-specific guidelines.",
  "What does the evidence say on aerobics?",
  "Describe safe postpartum exercise.",
];

const EXAMPLE_QUESTIONS = [
  "What are the absolute contraindications for exercise during pregnancy?",
  "What exercise guidelines apply during the third trimester?",
  "What does the evidence say about aerobic exercise and perinatal outcomes?",
  "Describe safe postpartum exercise recommendations from the textbook.",
];

interface EmptyStateProps {
  onQuestionClick?: (question: string) => void;
}

export function EmptyState({ onQuestionClick }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="flex flex-1 flex-col items-center justify-center gap-8 px-8 py-12 text-center"
    >
      {/* Icon */}
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
        className="flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-card shadow-sm"
      >
        <Leaf className="h-7 w-7 text-muted-foreground" />
      </motion.div>

      {/* Title & subtitle */}
      <div className="space-y-2">
        <motion.h2
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="text-2xl font-bold tracking-tight text-foreground"
        >
          <Typewriter words={TYPEWRITER_WORDS} speed={55} pauseMs={2400} />
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.22 }}
          className="mx-auto max-w-xs text-sm text-muted-foreground"
        >
          The textbook is indexed and ready. Ask any question about perinatal exercise.
        </motion.p>
      </div>

      {/* Suggested questions */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.35 }}
        className="w-full max-w-sm space-y-2"
      >
        <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Try asking
        </p>
        <div className="space-y-1.5">
          {EXAMPLE_QUESTIONS.map((q, i) => (
            <motion.button
              key={q}
              type="button"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 + i * 0.07 }}
              whileHover={{ x: 3 }}
              onClick={() => onQuestionClick?.(q)}
              className="group w-full rounded-lg border border-border bg-card px-4 py-2.5 text-left text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-muted hover:text-foreground"
            >
              <span className="mr-1.5 text-muted-foreground/50 transition-colors group-hover:text-muted-foreground">
                →
              </span>
              {q}
            </motion.button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
