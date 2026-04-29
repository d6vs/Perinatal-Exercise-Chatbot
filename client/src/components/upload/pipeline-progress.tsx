"use client";

import { motion } from "framer-motion";
import { Check, Loader2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { PIPELINE_STEPS } from "@/hooks/use-ingest";
import type { IngestStatus } from "@/services/ingest";

interface PipelineProgressProps {
  currentStep: number;
  status: IngestStatus;
}

export function PipelineProgress({ currentStep, status }: PipelineProgressProps) {
  const isCompleted = status === "completed";
  const isFailed = status === "failed";

  return (
    <div className="relative space-y-0">
      {PIPELINE_STEPS.map((step, idx) => {
        const done = isCompleted || idx < currentStep;
        const active = !isFailed && !isCompleted && idx === currentStep;
        const pending = !done && !active;
        const isLast = idx === PIPELINE_STEPS.length - 1;

        return (
          <motion.div
            key={step.label}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.07, duration: 0.25, ease: "easeOut" }}
            className="flex items-start gap-3"
          >
            {/* Timeline track */}
            <div className="relative flex flex-col items-center">
              {/* Circle */}
              <motion.div
                animate={
                  active
                    ? {
                        boxShadow: [
                          "0 0 0 0px oklch(0.5 0 0 / 0)",
                          "0 0 0 4px oklch(0.5 0 0 / 0.12)",
                          "0 0 0 0px oklch(0.5 0 0 / 0)",
                        ],
                      }
                    : {}
                }
                transition={active ? { repeat: Infinity, duration: 1.8 } : {}}
                className={cn(
                  "relative z-10 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border-2 transition-all duration-300",
                  done && "border-foreground bg-foreground",
                  active && "border-foreground bg-background",
                  pending && "border-border bg-background",
                  isFailed && active && "border-destructive bg-background"
                )}
              >
                {done ? (
                  <Check className="h-3 w-3 text-background" strokeWidth={3} />
                ) : active ? (
                  isFailed ? (
                    <AlertCircle className="h-3 w-3 text-destructive" />
                  ) : (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 0.7, ease: "linear" }}
                    >
                      <Loader2 className="h-3 w-3 text-foreground" />
                    </motion.div>
                  )
                ) : null}
              </motion.div>

              {/* Connector line */}
              {!isLast && (
                <div className="relative mt-0.5 h-5 w-px bg-border">
                  <motion.div
                    className="absolute inset-0 origin-top bg-foreground"
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: done ? 1 : 0 }}
                    transition={{ duration: 0.25, delay: 0.1 }}
                  />
                </div>
              )}
            </div>

            {/* Label */}
            <div className={cn("pb-5", isLast && "pb-0")}>
              <span
                className={cn(
                  "text-sm leading-6 transition-colors duration-200",
                  (done || active) ? "font-medium text-foreground" : "text-muted-foreground",
                  isFailed && active && "text-destructive"
                )}
              >
                {step.label}
              </span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
