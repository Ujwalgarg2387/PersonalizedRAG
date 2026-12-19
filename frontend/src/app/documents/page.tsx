"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Drawer,
  IconButton,
  InputAdornment,
  LinearProgress,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Skeleton,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Toolbar,
  Typography,
} from "@mui/material";

import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutlined";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import FolderOutlinedIcon from "@mui/icons-material/FolderOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";

import { documentApi } from "@/lib/documentApi";
import { useAuthStore } from "@/store/authStore";
import { Brand } from "@/components/AuthShell";
import DocumentPreviewDialog, {
  type PreviewTarget,
} from "@/components/documents/DocumentPreviewDialog";
import IndexingPipeline, {
  type PipelinePhase,
} from "@/components/documents/IndexingPipeline";
import type {
  DocumentItem,
  DocumentStorageResponse,
  FileType,
} from "@/app/types/document";

const cardSx = {
  p: { xs: 2, sm: 3 },
  borderRadius: "16px",
  boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
};

const fileTypes: { type: FileType; color: string }[] = [
  { type: "PDF", color: "#DC2626" },
  { type: "DOCX", color: "#2563EB" },
  { type: "TXT", color: "#0F766E" },
];

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const statusStyles = {
  UPLOADED: { label: "Uploaded", color: "#475569", bg: "#F1F5F9" },
  PROCESSING: { label: "Processing", color: "#B45309", bg: "#FEF3C7" },
  COMPLETED: { label: "Indexed", color: "#15803D", bg: "#DCFCE7" },
  FAILED: { label: "Failed", color: "#B91C1C", bg: "#FEE2E2" },
};

function StatusChip({ status }: { status: DocumentItem["status"] }) {
  const { label, color, bg } = statusStyles[status];

  return (
    <Chip
      size="small"
      label={label}
      sx={{ color, bgcolor: bg, fontWeight: 600 }}
    />
  );
}

function fileColors(filename: string) {
  const name = filename.toLowerCase();

  if (name.endsWith(".pdf")) return { color: "#DC2626", bg: "#FEF2F2" };
  if (name.endsWith(".docx")) return { color: "#2563EB", bg: "#EFF6FF" };

  return { color: "#0F766E", bg: "#F0FDFA" };
}

type Filter = "ALL" | "INDEXED" | "PROCESSING" | "ATTENTION";

const filters: { value: Filter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "INDEXED", label: "Indexed" },
  { value: "PROCESSING", label: "Processing" },
  { value: "ATTENTION", label: "Not indexed" },
];

function matchesFilter(document: DocumentItem, filter: Filter) {
  if (filter === "INDEXED") return document.status === "COMPLETED";
  if (filter === "PROCESSING") return document.status === "PROCESSING";
  if (filter === "ATTENTION") {
    return document.status === "UPLOADED" || document.status === "FAILED";
  }

  return true;
}

const drawerWidth = 256;

const drawerPaperSx = {
  width: drawerWidth,
  boxSizing: "border-box",
  borderColor: "divider",
};

const navItems = [
  { label: "Dashboard", icon: <DashboardOutlinedIcon />, href: "/" },
  { label: "My Documents", icon: <FolderOutlinedIcon />, href: "/documents" },
  {
    label: "Conversations",
    icon: <ChatBubbleOutlineIcon />,
    href: "/chat",
  },
];

export default function DocumentsPage() {
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const accessToken = useAuthStore((state) => state.accessToken);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [storage, setStorage] = useState<DocumentStorageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [pipeline, setPipeline] = useState<{
  id: number;
  filename: string;
  phase: PipelinePhase;
} | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState<"success" | "warning" | "info">(
    "success"
  );
  const [actionDocumentId, setActionDocumentId] = useState<string | null>(
    null
  );
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(
    null
  );

  const loadDocuments = useCallback(async () => {
    setPageError("");

    // Loaded separately, so a storage error never hides the document list.
    const [documentResult, storageResult] = await Promise.allSettled([
      documentApi.getDocuments(),
      documentApi.getStorageUsage(),
    ]);

    if (documentResult.status === "fulfilled") {
      setDocuments(documentResult.value);
    } else {
      setPageError(
        documentResult.reason?.response?.data?.message ||
          "Unable to load your documents. Please refresh."
      );
    }

    setStorage(
      storageResult.status === "fulfilled" ? storageResult.value : null
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!localStorage.getItem("accessToken")) {
      router.replace("/login");
      return;
    }

    loadDocuments();
  }, [loadDocuments, router]);

  // ==================== DOCUMENT UPLOAD ====================

  const uploadFile = async (file: File) => {
    setNotice("");
    setPageError("");

    const allowedExtensions = [".pdf", ".docx", ".txt"];

    const filename = file.name.toLowerCase();

    const isAllowed = allowedExtensions.some((extension) =>
      filename.endsWith(extension)
    );

    if (!isAllowed) {
      setPageError("Only PDF, DOCX and TXT files are supported.");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setPageError("File size must not exceed 20 MB.");
      return;
    }

    setUploading(true);
const run = { id: Date.now(), filename: file.name };
setPipeline({ ...run, phase: "uploading" });

try {
  const uploadedDocument = await documentApi.uploadDocument(file);

  // Same file already indexed: backend returned the existing document.
  // Nothing to embed, so just show success.
  if (uploadedDocument.status === "COMPLETED") {
  setPipeline(null);
  setNoticeType("info");
  setNotice(
    `"${uploadedDocument.originalFilename}" is already in your documents and ready to use.`
  );
  await loadDocuments();
  return;
}

  // Same file is being indexed right now (e.g. from another tab).
  if (uploadedDocument.status === "PROCESSING") {
    setPipeline(null);
    setNoticeType("info");
    setNotice("This document is already being processed.");
    await loadDocuments();
    return;
  }

  // UPLOADED (new file) or FAILED (earlier attempt): index it.
  setPipeline({ ...run, phase: "indexing" });

  try {
    await documentApi.indexDocument(uploadedDocument.id);
    setPipeline({ ...run, phase: "done" });
  } catch {
    setPipeline({ ...run, phase: "failed" });
  }

  await loadDocuments();
} catch (error: any) {
  setPipeline(null);
  setPageError(error.response?.data?.message || "Document upload failed.");
} finally {
  setUploading(false);
}
  };

  const handleUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    // Reset so the same file can be selected again.
    event.target.value = "";

    if (file) uploadFile(file);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setDragging(false);

    const file = event.dataTransfer.files?.[0];

    if (file && !uploading) uploadFile(file);
  };

  // ==================== INDEX DOCUMENT ====================

  const handleIndex = async (documentId: string) => {
    setActionDocumentId(documentId);

    setPageError("");
    setNotice("");

    try {
      await documentApi.indexDocument(documentId);

      setNoticeType("success");
      setNotice("Document indexed successfully.");

      await loadDocuments();
    } catch (error: any) {
      await loadDocuments();

      setPageError(
        error.response?.data?.message || "Document indexing failed."
      );
    } finally {
      setActionDocumentId(null);
    }
  };

  // ==================== DOWNLOAD DOCUMENT ====================

  const handleDownload = async (item: DocumentItem) => {
    setPageError("");

    try {
      const blob = await documentApi.downloadDocument(item.id);
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = item.originalFilename;
      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setPageError("Unable to download this document.");
    }
  };

  // ==================== DELETE DOCUMENT ====================

  const handleDelete = async (documentId: string) => {
    const confirmed = window.confirm(
  "Delete this document? It will also be removed from your knowledge base, and chat will no longer use it."
);

    if (!confirmed) return;

    setPageError("");
    setNotice("");

    try {
      await documentApi.deleteDocument(documentId);

      setNoticeType("success");
      setNotice("Document deleted successfully.");

      await loadDocuments();
    } catch (error: any) {
      setPageError(
        error.response?.data?.message || "Unable to delete document."
      );
    }
  };

  // ==================== LOGOUT ====================

  const handleLogout = () => {
    setDocuments([]);
    setStorage(null);
    setNotice("");
    setPageError("");
    setSearch("");
    setFilter("ALL");
    setLoading(true);

    logout();
    router.replace("/login");
  };

  const query = search.trim().toLowerCase();

  const visibleDocuments = documents.filter(
    (document) =>
      matchesFilter(document, filter) &&
      document.originalFilename.toLowerCase().includes(query)
  );

  const largestFiles = [...(storage?.files ?? [])]
    .sort((a, b) => b.fileSize - a.fileSize)
    .slice(0, 3);

  if (!accessToken) {
    return (
      <Box sx={{ display: "grid", placeItems: "center", height: "100dvh" }}>
        <CircularProgress />
      </Box>
    );
  }

  // ==================== SIDEBAR ====================

  const sidebar = (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <Box sx={{ px: 3, py: 2.5 }}>
        <Brand />
      </Box>

      <List sx={{ px: 2 }}>
        {navItems.map((item) => (
          <ListItemButton
            key={item.label}
            selected={item.href === "/documents"}
            onClick={() => {
              setMobileOpen(false);
              router.push(item.href);
            }}
            sx={{
              mb: 0.5,
              borderRadius: "10px",
              color: "text.secondary",
              "&.Mui-selected, &.Mui-selected:hover": {
                bgcolor: "primary.light",
                color: "primary.main",
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 40, color: "inherit" }}>
              {item.icon}
            </ListItemIcon>
            <ListItemText
              primary={item.label}
              slotProps={{ primary: { sx: { fontWeight: 600 } } }}
            />
          </ListItemButton>
        ))}
      </List>

      {/* USER PROFILE */}
      <Box sx={{ mt: "auto", p: 2 }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.25,
            p: 1.25,
            border: 1,
            borderColor: "divider",
            borderRadius: "12px",
          }}
        >
          <Avatar sx={{ bgcolor: "primary.main", width: 36, height: 36 }}>
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </Avatar>

          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
              {user?.name || "User"}
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              noWrap
              sx={{ display: "block" }}
            >
              {user?.email || ""}
            </Typography>
          </Box>

          <IconButton
            size="small"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogoutIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100dvh", bgcolor: "background.default" }}>
      {/* Mobile top bar */}
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          display: { md: "none" },
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <Toolbar sx={{ gap: 1.5 }}>
          <IconButton
            edge="start"
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
          >
            <MenuIcon />
          </IconButton>
          <Brand />
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          sx={{
            display: { xs: "block", md: "none" },
            "& .MuiDrawer-paper": drawerPaperSx,
          }}
        >
          {sidebar}
        </Drawer>

        <Drawer
          variant="permanent"
          sx={{
            display: { xs: "none", md: "block" },
            "& .MuiDrawer-paper": drawerPaperSx,
          }}
        >
          {sidebar}
        </Drawer>
      </Box>

      {/* ==================== MAIN CONTENT ==================== */}
      <Box component="main" sx={{ flexGrow: 1, minWidth: 0 }}>
        <Toolbar sx={{ display: { md: "none" } }} />

        <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
          {/* HEADER */}
          <Box
            sx={{
              p: { xs: 3, md: 4 },
              mb: 3,
              borderRadius: "20px",
              color: "#fff",
              background:
                "radial-gradient(circle at 90% 0%, rgba(165,180,252,0.4), transparent 45%), linear-gradient(120deg, #312E81 0%, #4F46E5 100%)",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <FolderOutlinedIcon />
              <Typography variant="h4" component="h1">
                My Documents
              </Typography>
            </Box>
            <Typography sx={{ mt: 1, color: "#E0E7FF" }}>
              All the files in your knowledge base.
            </Typography>
          </Box>

          {/* NOTIFICATIONS */}
          {pageError && (
            <Alert severity="error" onClose={() => setPageError("")} sx={{ mb: 2 }}>
              {pageError}
            </Alert>
          )}

          {notice && (
            <Alert severity={noticeType} onClose={() => setNotice("")} sx={{ mb: 2 }}>
              {notice}
            </Alert>
          )}

          {/* STORAGE */}
          <Paper variant="outlined" sx={{ ...cardSx, mb: 3 }}>
            <Typography variant="h6">Storage</Typography>

            {loading ? (
              <Skeleton height={96} />
            ) : !storage ? (
              <Typography variant="body2" color="text.secondary">
                Storage details are unavailable right now.
              </Typography>
            ) : (
              <>
                <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, mb: 2 }}>
                  <Typography variant="h5">
                    {formatFileSize(storage.totalStorageUsed)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    used by {storage.totalFiles}{" "}
                    {storage.totalFiles === 1 ? "file" : "files"}
                  </Typography>
                </Box>

                {/* Share of the used storage, per file type */}
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
                    gap: 2,
                  }}
                >
                  {fileTypes.map(({ type, color }) => {
                    const item = storage.storageByType[type];
                    const size = item?.totalSize ?? 0;
                    const count = item?.fileCount ?? 0;
                    const share = storage.totalStorageUsed
                      ? (size / storage.totalStorageUsed) * 100
                      : 0;

                    return (
                      <Box key={type}>
                        <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {type}
                          </Typography>
                          <Typography variant="body2">
                            {formatFileSize(size)}
                          </Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={share}
                          aria-label={`${type} share of used storage`}
                          sx={{
                            my: 0.75,
                            height: 8,
                            borderRadius: "10px",
                            bgcolor: "#F1F5F9",
                            "& .MuiLinearProgress-bar": { bgcolor: color },
                          }}
                        />
                        <Typography variant="caption" color="text.secondary">
                          {count} {count === 1 ? "file" : "files"}
                        </Typography>
                      </Box>
                    );
                  })}
                </Box>

                {largestFiles.length > 0 && (
                  <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: "divider" }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                      Largest files
                    </Typography>
                    {largestFiles.map((file) => (
                      <Box
                        key={file.id}
                        sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}
                      >
                        <Typography variant="body2" noWrap title={file.filename}>
                          {file.filename}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ flexShrink: 0 }}
                        >
                          {formatFileSize(file.fileSize)}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                )}
              </>
            )}
          </Paper>

          {/* UPLOAD */}
          <Paper variant="outlined" sx={{ ...cardSx, mb: 3 }}>
            {/* Drag and drop upload area */}
            <Box
              component="button"
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(event: React.DragEvent) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={(event: React.DragEvent) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                  setDragging(false);
                }
              }}
              onDrop={handleDrop}
              sx={{
                width: "100%",
                p: 3,
                font: "inherit",
                textAlign: "center",
                cursor: uploading ? "progress" : "pointer",
                border: "2px dashed",
                borderRadius: "12px",
                borderColor: dragging ? "primary.main" : "#CBD5E1",
                bgcolor: dragging ? "primary.light" : "#F8FAFC",
                transition: "background-color .2s, border-color .2s",
                "&:hover": { borderColor: "primary.main", bgcolor: "primary.light" },
              }}
            >
              <CloudUploadOutlinedIcon color="primary" sx={{ fontSize: 34 }} />
              <Typography sx={{ fontWeight: 600 }}>
                {uploading ? "Uploading..." : "Drop a file here or click to upload"}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                PDF, DOCX or TXT, up to 20 MB
              </Typography>
            </Box>

            <input
              ref={fileInputRef}
              type="file"
              hidden
              accept=".pdf,.docx,.txt"
              onChange={handleUpload}
            />

          {pipeline && (
  <IndexingPipeline
    key={pipeline.id}
    phase={pipeline.phase}
    filename={pipeline.filename}
    onClose={() => setPipeline(null)}
  />
)}
          </Paper>

          {/* ALL DOCUMENTS */}
          <Paper variant="outlined" sx={cardSx}>
            <Box sx={{ display: "flex", gap: 1, mb: 2 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search by file name"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                slotProps={{
                  htmlInput: { "aria-label": "Search documents" },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  },
                }}
              />
              <IconButton
                onClick={loadDocuments}
                title="Refresh documents"
                aria-label="Refresh documents"
              >
                <RefreshIcon />
              </IconButton>
            </Box>

            <ToggleButtonGroup
              exclusive
              size="small"
              color="primary"
              value={filter}
              onChange={(_, value) => {
                if (value) setFilter(value);
              }}
              aria-label="Filter documents"
              sx={{ flexWrap: "wrap" }}
            >
              {filters.map((item) => (
                <ToggleButton key={item.value} value={item.value} sx={{ px: 2 }}>
                  {item.label}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>

            {loading ? (
              <Box sx={{ mt: 2 }}>
                {[1, 2, 3].map((key) => (
                  <Skeleton key={key} height={56} />
                ))}
              </Box>
            ) : visibleDocuments.length === 0 ? (
              <Box sx={{ textAlign: "center", py: 6 }}>
                <Typography sx={{ fontWeight: 600 }}>
                  {documents.length === 0 ? "No documents yet" : "No matching documents"}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {documents.length === 0
                    ? "Upload your first file to get started."
                    : "Try a different search or filter."}
                </Typography>
              </Box>
            ) : (
              <>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block", mt: 2 }}
                >
                  Showing {visibleDocuments.length} of {documents.length}
                </Typography>
              <Box sx={{ mt: 1 }}>
                {visibleDocuments.map((item, index) => {
                  const { color, bg } = fileColors(item.originalFilename);

                  return (
                    <Box key={item.id}>
                      {index > 0 && <Divider />}

                      <Box
                        sx={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: 1.5,
                          py: 2,
                        }}
                      >
                        <Box
                          sx={{
                            width: 42,
                            height: 42,
                            borderRadius: "10px",
                            display: "grid",
                            placeItems: "center",
                            color,
                            bgcolor: bg,
                          }}
                        >
                          <DescriptionOutlinedIcon fontSize="small" />
                        </Box>

                        <Box sx={{ flex: "1 1 160px", minWidth: 0 }}>
                          <Typography noWrap title={item.originalFilename} sx={{ fontWeight: 600 }}>
                            {item.originalFilename}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {formatFileSize(item.fileSize)} · Uploaded{" "}
                            {formatDate(item.createdAt)}
                          </Typography>
                          {item.errorMessage && (
                            <Typography variant="caption" color="error" sx={{ display: "block" }}>
                              {item.errorMessage}
                            </Typography>
                          )}
                        </Box>

                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, ml: "auto" }}>
                          <StatusChip status={item.status} />

                          {(item.status === "UPLOADED" || item.status === "FAILED") && (
                            <Button
                              size="small"
                              variant="outlined"
                              disabled={actionDocumentId === item.id}
                              onClick={() => handleIndex(item.id)}
                            >
                              {actionDocumentId === item.id ? "Indexing..." : "Retry indexing"}
                            </Button>
                          )}

                          <IconButton
                            size="small"
                            title="Preview document"
                            aria-label={`Preview ${item.originalFilename}`}
                            onClick={() =>
                              setPreviewTarget({ id: item.id, filename: item.originalFilename })
                            }
                            sx={{ color: "text.secondary" }}
                          >
                            <VisibilityOutlinedIcon fontSize="small" />
                          </IconButton>

                          <IconButton
                            size="small"
                            title="Download document"
                            aria-label={`Download ${item.originalFilename}`}
                            onClick={() => handleDownload(item)}
                            sx={{ color: "text.secondary" }}
                          >
                            <DownloadOutlinedIcon fontSize="small" />
                          </IconButton>

                          <IconButton
                            size="small"
                            title="Delete document"
                            aria-label={`Delete ${item.originalFilename}`}
                            onClick={() => handleDelete(item.id)}
                            sx={{
                              color: "text.secondary",
                              "&:hover": { color: "error.main", bgcolor: "#FEF2F2" },
                            }}
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      </Box>
                    </Box>
                  );
                })}
              </Box>
              </>
            )}
          </Paper>
        </Container>
      </Box>

      <DocumentPreviewDialog
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />
    </Box>
  );
}