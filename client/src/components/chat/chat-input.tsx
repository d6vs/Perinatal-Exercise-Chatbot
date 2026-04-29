"use client";

import { useRef, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { SendHorizonal, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const MAX_CHARS = 2000;

const schema = z.object({
  message: z
    .string()
    .min(1, "Type a message to send")
    .max(MAX_CHARS, `Message must be under ${MAX_CHARS} characters`),
});

type FormValues = z.infer<typeof schema>;

interface ChatInputProps {
  onSend: (message: string) => Promise<void>;
  isLoading: boolean;
  disabled?: boolean;
  placeholder?: string;
}

export function ChatInput({
  onSend,
  isLoading,
  disabled,
  placeholder = "Ask something about your book…",
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { message: "" },
  });

  const message = watch("message");
  const charCount = message?.length ?? 0;
  const isDisabled = disabled || isLoading;

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [message]);

  const onSubmit = useCallback(
    async (data: FormValues) => {
      reset();
      await onSend(data.message);
    },
    [onSend, reset]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSubmit(onSubmit)();
      }
    },
    [handleSubmit, onSubmit]
  );

  const { ref: registerRef, ...restRegister } = register("message");

  return (
    <div className="border-t border-border bg-background/95 px-4 py-3 backdrop-blur-sm">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-2">
        {/* Validation error */}
        <AnimatePresence>
          {errors.message && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.18 }}
              className="flex items-center gap-1.5 text-xs text-destructive"
            >
              <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
              {errors.message.message}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Input wrapper */}
        <div
          className={cn(
            "flex items-end gap-2 rounded-xl border bg-card transition-colors duration-150",
            errors.message
              ? "border-destructive ring-1 ring-destructive/20"
              : "border-border focus-within:border-foreground/40"
          )}
        >
          <textarea
            {...restRegister}
            ref={(el) => {
              registerRef(el);
              textareaRef.current = el;
            }}
            placeholder={placeholder}
            disabled={isDisabled}
            onKeyDown={handleKeyDown}
            rows={1}
            className={cn(
              "min-h-[44px] max-h-[160px] flex-1 resize-none bg-transparent px-4 py-3",
              "text-sm leading-relaxed text-foreground placeholder:text-muted-foreground",
              "focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            )}
          />

          <div className="flex items-center gap-2 px-3 pb-2.5">
            {charCount > MAX_CHARS * 0.75 && (
              <span
                className={cn(
                  "tabular-nums text-[10px]",
                  charCount > MAX_CHARS * 0.95 ? "text-destructive" : "text-muted-foreground"
                )}
              >
                {charCount}/{MAX_CHARS}
              </span>
            )}
            <Button
              type="submit"
              size="icon-sm"
              disabled={isDisabled || !message?.trim()}
              className="flex-shrink-0"
              aria-label="Send message"
            >
              {isLoading ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 0.7, ease: "linear" }}
                >
                  <SendHorizonal className="h-3.5 w-3.5 opacity-50" />
                </motion.div>
              ) : (
                <SendHorizonal className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>
        </div>

        <p className="text-center text-[10px] text-muted-foreground">
          Enter to send · Shift+Enter for new line
        </p>
      </form>
    </div>
  );
}
