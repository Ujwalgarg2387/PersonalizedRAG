
import api from "@/lib/api";
import type {
  Conversation,
  ChatMessage,
  ChatResponse,
  CreateConversationRequest,
  SendMessageRequest,
  RenameConversationRequest,
} from "@/app/types/chat";

const CONVERSATION_ENDPOINT = "/conversations";

export const chatApi = {
  getConversations: async (): Promise<Conversation[]> => {
    const response = await api.get<Conversation[]>(
      CONVERSATION_ENDPOINT
    );
    return response.data;
  },

  createConversation: async (
    data: CreateConversationRequest
  ): Promise<Conversation> => {
    const response = await api.post<Conversation>(
      CONVERSATION_ENDPOINT,
      data
    );
    return response.data;
  },

  getMessages: async (
    conversationId: string
  ): Promise<ChatMessage[]> => {
    const response = await api.get<ChatMessage[]>(
      `${CONVERSATION_ENDPOINT}/${conversationId}/messages`
    );
    return response.data;
  },

  sendMessage: async (
    conversationId: string,
    data: SendMessageRequest
  ): Promise<ChatResponse> => {
    const response = await api.post<ChatResponse>(
      `${CONVERSATION_ENDPOINT}/${conversationId}/messages`,
      data
    );
    return response.data;
  },

  renameConversation: async (
    conversationId: string,
    data: RenameConversationRequest
  ): Promise<Conversation> => {
    const response = await api.patch<Conversation>(
      `${CONVERSATION_ENDPOINT}/${conversationId}`,
      data
    );
    return response.data;
  },

  deleteConversation: async (
    conversationId: string
  ): Promise<void> => {
    await api.delete(
      `${CONVERSATION_ENDPOINT}/${conversationId}`
    );
  },
};
