"use client";

import { useState, useCallback, useRef } from "react";
import { uploadFile, getIngestStatus, type IngestStatus } from "@/services/ingest";

export const PIPELINE_STEPS = [
  { label: "Reading document",    statuses: ["processing", "reading"] },
  { label: "Segmenting content",  statuses: ["chunking"] },
  { label: "Creating embeddings", statuses: ["embedding"] },
  { label: "Indexing knowledge",  statuses: ["indexing"] },
  { label: "Ready",               statuses: ["completed"] },
] as const;

export function statusToStep(status: IngestStatus): number {
  if (status === "idle") return -1;
  if (status === "completed") return PIPELINE_STEPS.length;
  const idx = PIPELINE_STEPS.findIndex((s) =>
    (s.statuses as readonly string[]).includes(status)
  );
  return idx >= 0 ? idx : 0;
}

interface UseIngestReturn {
  file: File | null;
  status: IngestStatus;
  currentStep: number;
  isUploading: boolean;
  isPolling: boolean;
  error: string | null;
  setFile: (file: File | null) => void;
  startUpload: () => Promise<void>;
  reset: () => void;
}

export function useIngest(): UseIngestReturn {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<IngestStatus>("idle");
  const [currentStep, setCurrentStep] = useState(-1);
  const [isUploading, setIsUploading] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    setIsPolling(false);
  }, []);

  const startPolling = useCallback(() => {
    setIsPolling(true);
    pollRef.current = setInterval(async () => {
      try {
        const { status: s } = await getIngestStatus();
        setStatus(s);
        setCurrentStep(statusToStep(s));
        if (s === "completed" || s === "failed") {
          stopPolling();
          if (s === "failed") setError("Ingestion failed. Please try again.");
        }
      } catch {
        stopPolling();
        setError("Failed to fetch ingestion status.");
      }
    }, 1000);
  }, [stopPolling]);

  const startUpload = useCallback(async () => {
    if (!file) return;
    setError(null);
    setIsUploading(true);
    setStatus("processing");
    setCurrentStep(0);
    try {
      await uploadFile(file);
      setIsUploading(false);
      startPolling();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : (err as { message?: string })?.message ?? "Upload failed.";
      setError(message);
      setIsUploading(false);
      setStatus("failed");
    }
  }, [file, startPolling]);

  const reset = useCallback(() => {
    stopPolling();
    setFile(null);
    setStatus("idle");
    setCurrentStep(-1);
    setIsUploading(false);
    setError(null);
  }, [stopPolling]);

  return { file, status, currentStep, isUploading, isPolling, error, setFile, startUpload, reset };
}
