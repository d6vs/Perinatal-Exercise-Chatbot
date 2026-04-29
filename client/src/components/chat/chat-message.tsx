"use client";

import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Leaf, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { CitationsPanel } from "./citations-panel";
import type { Message } from "@/types/chat";

interface ChatMessageProps {
  message: Message;
  index: number;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function ChatMessage({ message, index }: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className={cn("group flex gap-3", isUser ? "flex-row-reverse" : "flex-row")}
    >
      {/* Avatar */}
      <div
        className={cn(
          "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
          isUser
            ? "bg-primary text-primary-foreground"
            : "border border-border bg-muted text-muted-foreground"
        )}
      >
        {isUser ? (
          <User className="h-3.5 w-3.5" />
        ) : (
          <Leaf className="h-3.5 w-3.5" />
        )}
      </div>

      {/* Content */}
      <div className={cn("flex min-w-0 flex-1 flex-col gap-1", isUser && "items-end")}>
        {/* Role label */}
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          {isUser ? "You" : "Natal"}
        </span>

        {isUser ? (
          /* User bubble — compact pill */
          <div className="max-w-[78%] rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm leading-relaxed text-primary-foreground">
            <p className="whitespace-pre-wrap">{message.content}</p>
          </div>
        ) : (
          /* Assistant — document style with left accent */
          <div className="w-full border-l-2 border-border pl-4 transition-colors group-hover:border-foreground/30">
            <div className="prose prose-sm max-w-none text-foreground [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_a]:text-foreground [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_h1]:text-base [&_h1]:font-semibold [&_h2]:text-sm [&_h2]:font-semibold [&_h3]:text-sm [&_h3]:font-medium [&_li]:text-sm [&_ol]:pl-5 [&_p]:text-sm [&_p]:leading-relaxed [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3 [&_strong]:font-semibold [&_ul]:pl-5">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
            </div>

            {/* Out-of-scope indicator */}
            {message.isInDomain === false && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="mt-2 text-[11px] text-muted-foreground"
              >
                This question is outside the scope of the Perinatal Exercise Specialist textbook.
              </motion.p>
            )}

            {/* Citations */}
            {message.citations && message.citations.length > 0 && (
              <div className="mt-3">
                <CitationsPanel citations={message.citations} />
              </div>
            )}
          </div>
        )}

        {/* Timestamp */}
        <span className="px-0.5 text-[10px] text-muted-foreground/60">
          {formatTime(message.timestamp)}
        </span>
      </div>
    </motion.div>
  );
}
