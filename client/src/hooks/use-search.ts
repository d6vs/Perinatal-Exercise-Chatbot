"use client";

import { useCallback, useEffect, useState } from "react";
import { runSearch } from "@/services/search";
import type { SearchResponse } from "@/types/search";

interface UseSearchState {
  data: SearchResponse | null;
  isLoading: boolean;
  error: string | null;
}

interface UseSearchReturn extends UseSearchState {
  refetch: () => void;
}

export function useSearch(
  question: string | null,
  opts: { summarise?: boolean; topK?: number } = {}
): UseSearchReturn {
  const [state, setState] = useState<UseSearchState>({
    data: null,
    isLoading: false,
    error: null,
  });

  const load = useCallback(async () => {
    if (!question) return;
    setState({ data: null, isLoading: true, error: null });
    try {
      const res = await runSearch(question, opts);
      setState({ data: res, isLoading: false, error: null });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : (err as { message?: string })?.message ?? "Search failed.";
      setState({ data: null, isLoading: false, error: message });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question, opts.summarise, opts.topK]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, refetch: load };
}
