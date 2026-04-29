"use client";

import { useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, FileText, X, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface DropZoneProps {
  file: File | null;
  onFileSelect: (file: File | null) => void;
  disabled?: boolean;
}

const ACCEPTED_MIME = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const ACCEPTED_EXT = [".pdf", ".docx"];

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DropZone({ file, onFileSelect, disabled }: DropZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [dragError, setDragError] = useState<string | null>(null);

  const validateAndSet = useCallback(
    (f: File) => {
      const isValid =
        ACCEPTED_MIME.includes(f.type) ||
        ACCEPTED_EXT.some((ext) => f.name.toLowerCase().endsWith(ext));
      if (!isValid) {
        setDragError("Only PDF and DOCX files are supported.");
        return;
      }
      setDragError(null);
      onFileSelect(f);
    },
    [onFileSelect]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const f = e.dataTransfer.files[0];
      if (f) validateAndSet(f);
    },
    [validateAndSet]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) validateAndSet(f);
      e.target.value = "";
    },
    [validateAndSet]
  );

  if (file) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="flex items-start gap-3 rounded-xl border border-border bg-card px-4 py-3"
      >
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-muted">
          <FileText className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{file.name}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{formatSize(file.size)}</p>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={() => onFileSelect(null)}
            className="flex-shrink-0 rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Remove file"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </motion.div>
    );
  }

  return (
    <div className="space-y-2">
      <motion.label
        htmlFor="file-upload"
        className={cn(
          "relative flex h-36 cursor-pointer flex-col items-center justify-center gap-3",
          "rounded-xl border-2 border-dashed border-border transition-all duration-200",
          "hover:border-foreground/40 hover:bg-muted/40",
          isDragOver && "border-foreground/60 bg-muted/60",
          disabled && "pointer-events-none opacity-50"
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        animate={{ scale: isDragOver ? 1.015 : 1 }}
        transition={{ duration: 0.15 }}
      >
        <input
          id="file-upload"
          type="file"
          accept=".pdf,.docx"
          className="sr-only"
          onChange={handleChange}
          disabled={disabled}
        />
        <motion.div
          className="flex flex-col items-center gap-2"
          animate={{ y: isDragOver ? -4 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
            <Upload className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-foreground">
              {isDragOver ? "Drop to upload" : "Drop your book here"}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">PDF or DOCX · Click to browse</p>
          </div>
        </motion.div>
      </motion.label>

      <AnimatePresence>
        {dragError && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="flex items-center gap-1.5 text-xs text-destructive"
          >
            <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
            {dragError}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
