import { apiPost } from "./api";
import type { Citation } from "@/types/chat";

export interface ChatApiResponse {
  answer: string;
  citations: Citation[];
  is_in_domain: boolean;
  context_used: boolean;
  session_id?: string;
}

export async function sendMessage(question: string): Promise<ChatApiResponse> {
  return apiPost<ChatApiResponse>("/api/v1/chat", { question });
}

