
import api from "@/lib/api";
import type {
  UserMemory as Memory,
  CreateMemoryRequest,
  UpdateMemoryRequest,
  UpdateMemoryStatusRequest,
} from "@/app/types/memory";

const MEMORY_ENDPOINT = "/users/memories";

export const memoryApi = {
  getAll: async (): Promise<Memory[]> => {
    const response = await api.get<Memory[]>(MEMORY_ENDPOINT);
    return response.data;
  },

  getActive: async (): Promise<Memory[]> => {
    const response = await api.get<Memory[]>(
      `${MEMORY_ENDPOINT}/active`
    );
    return response.data;
  },

  getById: async (id: string): Promise<Memory> => {
    const response = await api.get<Memory>(
      `${MEMORY_ENDPOINT}/${id}`
    );
    return response.data;
  },

  create: async (data: CreateMemoryRequest): Promise<Memory> => {
    const response = await api.post<Memory>(
      MEMORY_ENDPOINT,
      data
    );
    return response.data;
  },

  update: async (
    id: string,
    data: UpdateMemoryRequest
  ): Promise<Memory> => {
    const response = await api.put<Memory>(
      `${MEMORY_ENDPOINT}/${id}`,
      data
    );
    return response.data;
  },

  updateStatus: async (
    id: string,
    data: UpdateMemoryStatusRequest
  ): Promise<Memory> => {
    const response = await api.patch<Memory>(
      `${MEMORY_ENDPOINT}/${id}/status`,
      data
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`${MEMORY_ENDPOINT}/${id}`);
  },
};
