export type DocumentStatus =
  | "UPLOADED"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED";

export interface DocumentItem {
  id: string;
  originalFilename: string;
  contentType: string;
  fileSize: number;
  status: DocumentStatus;
  errorMessage?: string | null;
  createdAt: string;
}
export type FileType = "PDF" | "DOCX" | "TXT";

export interface StorageByType {
  fileCount: number;
  totalSize: number;
}

export interface StorageFile {
  id: string;
  filename: string;
  fileType: FileType;
  fileSize: number;
}

export interface DocumentStorageResponse {
  totalStorageUsed: number;
  totalFiles: number;
  // A type with no files may be missing from the response.
  storageByType: Partial<Record<FileType, StorageByType>>;
  files: StorageFile[];
}