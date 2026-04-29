import { apiGet, apiPost, apiDelete } from "./api";
import type {
  BookMeta,
  SavedItem,
  SavedListResponse,
  SearchResponse,
  SearchResult,
} from "@/types/search";

export async function fetchBookMeta(): Promise<BookMeta> {
  return apiGet<BookMeta>("/api/v1/meta");
}

export async function runSearch(
  question: string,
  opts: { summarise?: boolean; topK?: number } = {}
): Promise<SearchResponse> {
  const params = new URLSearchParams();
  if (opts.summarise) params.set("summarise", "true");
  const qs = params.toString();
  const path = `/api/v1/search${qs ? `?${qs}` : ""}`;
  return apiPost<SearchResponse>(path, {
    question,
    ...(opts.topK ? { top_k: opts.topK } : {}),
  });
}

export async function saveResult(
  question: string,
  result: SearchResult,
  note?: string
): Promise<SavedItem> {
  return apiPost<SavedItem>("/api/v1/saved", { question, result, note });
}

export async function listSaved(): Promise<SavedListResponse> {
  return apiGet<SavedListResponse>("/api/v1/saved");
}

export async function deleteSaved(id: string): Promise<void> {
  await apiDelete(`/api/v1/saved/${id}`);
}
