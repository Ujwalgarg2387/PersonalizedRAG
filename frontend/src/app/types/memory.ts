
export type MemoryCategory =
  | "PROFILE"
  | "PREFERENCE"
  | "PROJECT"
  | "GOAL"
  | "OTHER";

export type MemorySourceType = "CONVERSATION" | "MANUAL";

export interface UserMemory {
  id: string;
  content: string;
  category: MemoryCategory;
  sourceType: MemorySourceType;
  sourceConversationId: string | null;
  sourceMessageId: string | null;
  importance: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMemoryRequest {
  content: string;
  category: MemoryCategory;
  importance: number;
}

export interface UpdateMemoryRequest {
  content: string;
  category: MemoryCategory;
  importance: number;
}

export interface UpdateMemoryStatusRequest {
  active: boolean;
}
