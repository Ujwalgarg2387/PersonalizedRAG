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
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Skeleton,
  Toolbar,
  Typography,
} from "@mui/material";

import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import FolderOutlinedIcon from "@mui/icons-material/FolderOutlined";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutlined";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import LogoutIcon from "@mui/icons-material/Logout";
import RefreshIcon from "@mui/icons-material/Refresh";
import MenuIcon from "@mui/icons-material/Menu";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

import { chatApi } from "@/lib/chatApi";
import { documentApi } from "@/lib/documentApi";
import { useAuthStore } from "@/store/authStore";
import { Brand } from "@/components/AuthShell";
import DocumentPreviewDialog, {
  type PreviewTarget,
} from "@/components/documents/DocumentPreviewDialog";
import IndexingPipeline, {
  type PipelinePhase,
} from "@/components/documents/IndexingPipeline";
import type { Conversation } from "@/app/types/chat";
import type { DocumentItem } from "@/app/types/document";

const drawerWidth = 256;

const cardSx = {
  borderRadius: "16px",
  boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
};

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

// ==================== DASHBOARD ====================

export default function DashboardPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  // ==================== STATES ====================

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [pageError, setPageError] = useState("");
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
  const [pipeline, setPipeline] = useState<{
    id: number;
    filename: string;
    phase: PipelinePhase;
  } | null>(null);

  // ==================== LOAD DASHBOARD ====================

  const loadDashboard = useCallback(async () => {
    setPageError("");

    try {
      const [documentList, conversationList] = await Promise.all([
        documentApi.getDocuments(),
        chatApi.getConversations(),
      ]);

      setDocuments(documentList);
      setConversations(conversationList);
    } catch (error: any) {
      setPageError(
        error.response?.data?.message ||
        "Unable to load dashboard data. Please refresh."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const accessToken = useAuthStore((state) => state.accessToken);
  // ==================== AUTH CHECK ====================

  useEffect(() => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      router.replace("/login");
      return;
    }

    loadDashboard();
  }, [loadDashboard, router]);

  // ==================== LOGOUT ====================

  const handleLogout = () => {
    setDocuments([]);
    setConversations([]);
    setNotice("");
    setPageError("");
    setPipeline(null);
    setLoading(true);

    logout();
    router.replace("/login");
  };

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
  await loadDashboard();
  return;
}

  // Same file is being indexed right now (e.g. from another tab).
  if (uploadedDocument.status === "PROCESSING") {
    setPipeline(null);
    setNoticeType("info");
    setNotice("This document is already being processed.");
    await loadDashboard();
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

  await loadDashboard();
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

      await loadDashboard();
    } catch (error: any) {
      await loadDashboard();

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
      "Are you sure you want to delete this document?"
    );

    if (!confirmed) return;

    setPageError("");
    setNotice("");

    try {
      await documentApi.deleteDocument(documentId);

      setNoticeType("success");
      setNotice("Document deleted successfully.");

      await loadDashboard();
    } catch (error: any) {
      setPageError(
        error.response?.data?.message || "Unable to delete document."
      );
    }
  };

  // ==================== STATISTICS ====================

  const completedDocuments = documents.filter(
    (document) => document.status === "COMPLETED"
  ).length;

  const stats = [
    {
      label: "Total documents",
      value: documents.length,
      icon: <DescriptionOutlinedIcon />,
      color: "#4F46E5",
      bg: "#EEF2FF",
    },
    {
      label: "Indexed documents",
      value: completedDocuments,
      icon: <TaskAltIcon />,
      color: "#15803D",
      bg: "#DCFCE7",
    },
    {
      label: "Conversations",
      value: conversations.length,
      icon: <ChatBubbleOutlineIcon />,
      color: "#0F766E",
      bg: "#CCFBF1",
    },
  ];

  const navItems = [
    { label: "Dashboard", icon: <DashboardOutlinedIcon />, target: null },
    {
      label: "My Documents",
      icon: <FolderOutlinedIcon />,
      target: "documents-section",
    },
    {
      label: "Conversations",
      icon: <ChatBubbleOutlineIcon />,
      target: "conversations-section",
    },
  ];

  const goTo = (target: string | null) => {
    setMobileOpen(false);

    // "My Documents" has its own page.
    if (target === "documents-section") {
      router.push("/documents");
      return;
    }

    if (target === "conversations-section") {
      router.push("/chat");
      return;
    }

    // Wait for the mobile drawer to close before scrolling.
    setTimeout(() => {
      if (!target) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      document.getElementById(target)?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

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
            selected={item.target === null}
            onClick={() => goTo(item.target)}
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

  const drawerPaperSx = {
    width: drawerWidth,
    boxSizing: "border-box",
    borderColor: "divider",
  };

  // ==================== UI ====================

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
          {/* HERO */}
          <Box
            sx={{
              p: { xs: 3, md: 4 },
              mb: 3,
              borderRadius: "20px",
              color: "#fff",
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              alignItems: { xs: "flex-start", sm: "center" },
              justifyContent: "space-between",
              gap: 3,
              background:
                "radial-gradient(circle at 90% 0%, rgba(165,180,252,0.4), transparent 45%), linear-gradient(120deg, #312E81 0%, #4F46E5 100%)",
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h4" component="h1" sx={{ overflowWrap: "anywhere" }}>
                Welcome back, {user?.name?.split(" ")[0] || "there"}
              </Typography>
              <Typography sx={{ mt: 1, color: "#E0E7FF" }}>
                Your personal knowledge workspace.
              </Typography>
            </Box>

            <Button
              variant="contained"
              endIcon={<ArrowForwardIcon />}
              onClick={() => router.push("/chat")}
              sx={{
                flexShrink: 0,
                bgcolor: "#fff",
                color: "primary.dark",
                "&:hover": { bgcolor: "#EEF2FF" },
              }}
            >
              Open AI Chat
            </Button>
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

          {/* STATISTICS */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
              gap: 2,
              mb: 3,
            }}
          >
            {stats.map((stat) => (
              <Paper
                key={stat.label}
                variant="outlined"
                sx={{ ...cardSx, p: 2.5, display: "flex", alignItems: "center", gap: 2 }}
              >
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    flexShrink: 0,
                    borderRadius: "12px",
                    display: "grid",
                    placeItems: "center",
                    color: stat.color,
                    bgcolor: stat.bg,
                  }}
                >
                  {stat.icon}
                </Box>
                <Box>
                  <Typography variant="h5">
                    {loading ? <Skeleton width={32} /> : stat.value}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {stat.label}
                  </Typography>
                </Box>
              </Paper>
            ))}
          </Box>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1.7fr) minmax(0, 1fr)" },
              gap: 3,
              alignItems: "start",
            }}
          >
            {/* ==================== DOCUMENTS ==================== */}
            <Paper
              id="documents-section"
              variant="outlined"
              sx={{ ...cardSx, p: { xs: 2, sm: 3 }, scrollMarginTop: 80 }}
            >
              <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, mb: 2 }}>
                <Box>
                  <Typography variant="h6">My Documents</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Files uploaded to your knowledge base.
                  </Typography>
                </Box>
                <IconButton
                  onClick={loadDashboard}
                  title="Refresh dashboard"
                  aria-label="Refresh dashboard"
                  sx={{ alignSelf: "center" }}
                >
                  <RefreshIcon />
                </IconButton>
              </Box>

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

              {loading ? (
                <Box sx={{ mt: 2 }}>
                  {[1, 2, 3].map((key) => (
                    <Skeleton key={key} height={56} />
                  ))}
                </Box>
              ) : documents.length === 0 ? (
                <Box sx={{ textAlign: "center", py: 4 }}>
                  <Typography sx={{ fontWeight: 600 }}>No documents yet</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Upload your first file to get started.
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ mt: 1 }}>
                  {documents.map((item, index) => {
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
              )}
            </Paper>

            {/* ==================== CONVERSATIONS ==================== */}
            <Paper
              id="conversations-section"
              variant="outlined"
              sx={{ ...cardSx, p: { xs: 2, sm: 3 }, scrollMarginTop: 80 }}
            >
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5 }}>
                <Typography variant="h6">Recent Conversations</Typography>
                <Button size="small" onClick={() => router.push("/chat")}>
                  View all
                </Button>
              </Box>

              {loading ? (
                [1, 2, 3].map((key) => <Skeleton key={key} height={52} />)
              ) : conversations.length === 0 ? (
                <Box sx={{ py: 3, textAlign: "center" }}>
                  <ChatBubbleOutlineIcon color="disabled" sx={{ fontSize: 36 }} />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    No conversations yet. Start a new one with your AI assistant.
                  </Typography>
                  <Button
                    variant="outlined"
                    size="small"
                    sx={{ mt: 2 }}
                    onClick={() => router.push("/chat")}
                  >
                    Start chatting
                  </Button>
                </Box>
              ) : (
                <List disablePadding>
                  {conversations.slice(0, 5).map((conversation) => (
                    <ListItemButton
                      key={conversation.id}
                      onClick={() => router.push(`/chat?conversationId=${conversation.id}`)}
                      sx={{ borderRadius: "10px", px: 1, py: 1 }}
                    >
                      <ListItemIcon sx={{ minWidth: 42 }}>
                        <ChatBubbleOutlineIcon fontSize="small" color="primary" />
                      </ListItemIcon>
                      <ListItemText
                        primary={conversation.title || "New conversation"}
                        secondary={`Last updated ${formatDate(conversation.updatedAt)}`}
                        slotProps={{
                          primary: { noWrap: true, sx: { fontWeight: 600 } },
                          secondary: { variant: "caption" },
                        }}
                      />
                    </ListItemButton>
                  ))}
                </List>
              )}
            </Paper>
          </Box>
        </Container>
      </Box>

      <DocumentPreviewDialog
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />
    </Box>
  );
}