import { apiGet, apiPostForm } from "./api";

export type IngestStatus =
  | "idle"
  | "processing"
  | "reading"
  | "chunking"
  | "embedding"
  | "indexing"
  | "completed"
  | "failed";

export interface IngestResponse {
  status: IngestStatus;
}

export async function uploadFile(file: File): Promise<IngestResponse> {
  const formData = new FormData();
  formData.append("file", file);
  return apiPostForm<IngestResponse>("/api/v1/ingest", formData);
}

export async function getIngestStatus(): Promise<IngestResponse> {
  return apiGet<IngestResponse>("/api/v1/ingest/status");
}
