import api from "@/lib/api";
import type { DocumentItem, DocumentStorageResponse } from "@/app/types/document";

const DOCUMENT_ENDPOINT = "/documents";

export const documentApi = {
  getDocuments: async (): Promise<DocumentItem[]> => {
    const response = await api.get<DocumentItem[]>(
      DOCUMENT_ENDPOINT
    );
    return response.data;
  },

  uploadDocument: async (file: File): Promise<DocumentItem> => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await api.post<DocumentItem>(
      `${DOCUMENT_ENDPOINT}/upload`,
      formData
    );
    return response.data;
  },

  indexDocument: async (documentId: string): Promise<void> => {
    await api.post(
      `${DOCUMENT_ENDPOINT}/${documentId}/index`
    );
  },

  previewDocument: async (documentId: string): Promise<Blob> => {
    const response = await api.get<Blob>(
      `${DOCUMENT_ENDPOINT}/${documentId}/preview`, {
      responseType: "blob",
    });
    return response.data;
  },

  downloadDocument: async (documentId: string): Promise<Blob> => {
    const response = await api.get<Blob>(
      `${DOCUMENT_ENDPOINT}/${documentId}/download`, {
      responseType: "blob",
    });
    return response.data;
  },

  deleteDocument: async (documentId: string): Promise<void> => {
    await api.delete(
      `${DOCUMENT_ENDPOINT}/${documentId}`
    );
  },

  getStorageUsage: async (): Promise<DocumentStorageResponse> => {
    const response = await api.get<DocumentStorageResponse>(
      `${DOCUMENT_ENDPOINT}/storage`
    );
    return response.data;
},
};