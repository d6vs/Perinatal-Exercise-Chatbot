export interface Citation {
  src: string;
  page?: string | number;
  chapter?: string;
  score?: number;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  citations?: Citation[];
  isInDomain?: boolean;
  contextUsed?: boolean;
}
