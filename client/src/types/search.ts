export interface SearchResult {
  rank: number;
  text: string;
  score: number;
  book_title: string;
  page?: string | null;
  chapter?: string | null;
  subsection?: string | null;
  source_id: string;
}

export interface SearchResponse {
  question: string;
  processed_query: string;
  is_in_domain: boolean;
  results: SearchResult[];
  summary?: string | null;
  total_results: number;
}

export interface BookMeta {
  title: string;
  authors: string[];
  references: string[];
  disclaimer: string;
  namespace: string;
}

export interface SavedItem {
  id: string;
  question: string;
  result: SearchResult;
  note?: string | null;
  saved_at: string;
}

export interface SavedListResponse {
  items: SavedItem[];
  total: number;
}
