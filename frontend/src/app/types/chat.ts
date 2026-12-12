
export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface Citation {
  documentId: string;
  filename: string;
  pageNumber: number | null;
}

export interface ChatMessage {
  id: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  createdAt: string;
  citations?: Citation[];
}

export interface ChatResponse {
  conversationId: string;
  messageId: string;
  answer: string;
  citations: Citation[];
  createdAt: string;
}

export interface CreateConversationRequest {
  title: string;
}

export interface SendMessageRequest {
  message: string;
}

export interface RenameConversationRequest {
  title: string;
}
