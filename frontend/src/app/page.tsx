
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Drawer,
  IconButton,
  LinearProgress,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";

import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import FolderOutlinedIcon from "@mui/icons-material/FolderOutlined";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutlined";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import LogoutIcon from "@mui/icons-material/Logout";
import RefreshIcon from "@mui/icons-material/Refresh";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import ArrowForwardIosIcon from "@mui/icons-material/ArrowForwardIos";

import api from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

// ==================== INTERFACES ====================

interface DocumentItem {
  id: string;
  originalFilename: string;
  contentType: string;
  fileSize: number;
  status: "UPLOADED" | "PROCESSING" | "COMPLETED" | "FAILED";
  errorMessage?: string | null;
  createdAt: string;
}

interface ConversationItem {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

const drawerWidth = 250;

// ==================== HELPER FUNCTIONS ====================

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

function StatusChip({
  status,
}: {
  status: DocumentItem["status"];
}) {
  const color =
    status === "COMPLETED"
      ? "success"
      : status === "FAILED"
        ? "error"
        : status === "PROCESSING"
          ? "warning"
          : "default";

  return <Chip size="small" label={status} color={color} />;
}

// ==================== DASHBOARD ====================

export default function DashboardPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  // ==================== STATES ====================

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [pageError, setPageError] = useState("");
  const [notice, setNotice] = useState("");

  const [actionDocumentId, setActionDocumentId] = useState<string | null>(
    null
  );

  // ==================== LOAD DASHBOARD ====================

  const loadDashboard = useCallback(async () => {
    setPageError("");

    try {
      const [documentsResponse, conversationsResponse] = await Promise.all([
        api.get<DocumentItem[]>("/documents"),
        api.get<ConversationItem[]>("/conversations"),
      ]);

      setDocuments(documentsResponse.data);
      setConversations(conversationsResponse.data);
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
    setLoading(true);

    logout();
    router.replace("/login");
};

  // ==================== DOCUMENT UPLOAD ====================

  const handleUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setNotice("");
    setPageError("");

    const allowedExtensions = [".pdf", ".docx", ".txt"];

    const filename = file.name.toLowerCase();

    const isAllowed = allowedExtensions.some((extension) =>
      filename.endsWith(extension)
    );

    if (!isAllowed) {
      setPageError("Only PDF, DOCX and TXT files are supported.");
      event.target.value = "";
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setPageError("File size must not exceed 20 MB.");
      event.target.value = "";
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();

      formData.append("file", file);

      const uploadResponse = await api.post<DocumentItem>(
        "/documents/upload",
        formData
      );

      const uploadedDocument = uploadResponse.data;

      setNotice("Document uploaded. Starting indexing...");

      try {
        await api.post(`/documents/${uploadedDocument.id}/index`);

        setNotice("Document uploaded and indexed successfully.");
      } catch {
        setNotice(
          "Document uploaded, but indexing failed. You can retry indexing from the document list."
        );
      }

      await loadDashboard();
    } catch (error: any) {
      setPageError(
        error.response?.data?.message || "Document upload failed."
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  // ==================== INDEX DOCUMENT ====================

  const handleIndex = async (documentId: string) => {
    setActionDocumentId(documentId);

    setPageError("");
    setNotice("");

    try {
      await api.post(`/documents/${documentId}/index`);

      setNotice("Document indexed successfully.");

      await loadDashboard();
    } catch (error: any) {
      setPageError(
        error.response?.data?.message || "Document indexing failed."
      );

      await loadDashboard();
    } finally {
      setActionDocumentId(null);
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
      await api.delete(`/documents/${documentId}`);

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


  if (!accessToken) {
    return (
        <Box
            sx={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                height: "100dvh",
            }}
        >
            <CircularProgress />
        </Box>
    );
}

  // ==================== UI ====================

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        bgcolor: "#F8FAFC",
      }}
    >
      {/* ==================== SIDEBAR ==================== */}

      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: drawerWidth,
            boxSizing: "border-box",
            borderRight: "1px solid #E2E8F0",
            bgcolor: "#FFFFFF",
          },
        }}
      >
        <Toolbar sx={{ px: 3 }}>
          <AutoAwesomeIcon color="primary" sx={{ mr: 1.5 }} />

          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Personal AI
          </Typography>
        </Toolbar>

        <Divider />

        <Box sx={{ px: 2, py: 2 }}>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{
              px: 1,
              fontWeight: 700,
            }}
          >
            WORKSPACE
          </Typography>

          <List>
            <ListItemButton selected>
              <ListItemIcon>
                <DashboardOutlinedIcon />
              </ListItemIcon>

              <ListItemText primary="Dashboard" />
            </ListItemButton>

            <ListItemButton
              onClick={() =>
                document
                  .getElementById("documents-section")
                  ?.scrollIntoView({
                    behavior: "smooth",
                  })
              }
            >
              <ListItemIcon>
                <FolderOutlinedIcon />
              </ListItemIcon>

              <ListItemText primary="My Documents" />
            </ListItemButton>

            <ListItemButton
              onClick={() =>
                document
                  .getElementById("conversations-section")
                  ?.scrollIntoView({
                    behavior: "smooth",
                  })
              }
            >
              <ListItemIcon>
                <ChatBubbleOutlineIcon />
              </ListItemIcon>

              <ListItemText primary="Conversations" />
            </ListItemButton>
          </List>
        </Box>

        {/* USER PROFILE */}

        <Box sx={{ mt: "auto", p: 2 }}>
          <Divider sx={{ mb: 2 }} />

          <Stack
            sx={{
              display: "flex",
              flexDirection: "row",
              gap: 1.5,
              alignItems: "center",
            }}
          >
            <Avatar sx={{ bgcolor: "primary.main" }}>
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </Avatar>

            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography sx={{ fontWeight: 600 }} noWrap>
                {user?.name || "User"}
              </Typography>

              <Typography
                variant="caption"
                color="text.secondary"
                noWrap
              >
                {user?.email || ""}
              </Typography>
            </Box>

            <IconButton onClick={handleLogout} title="Sign out">
              <LogoutIcon />
            </IconButton>
          </Stack>
        </Box>
      </Drawer>

      {/* ==================== MAIN CONTENT ==================== */}

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
        }}
      >
        <Toolbar />

        <Container maxWidth="xl" sx={{ py: 4 }}>

          {/* HEADER */}

          <Stack
            sx={{
              display: "flex",
              flexDirection: {
                xs: "column",
                sm: "row",
              },
              justifyContent: "space-between",
              alignItems: {
                xs: "flex-start",
                sm: "center",
              },
              gap: 2,
              mb: 4,
            }}
          >
            <Box>
              <Typography variant="h4">
                Dashboard
              </Typography>

              <Typography
                color="text.secondary"
                sx={{ mt: 0.5 }}
              >
                Your personal knowledge workspace.
              </Typography>
            </Box>

            <Stack
              sx={{
                display: "flex",
                flexDirection: "row",
                gap: 1,
                alignItems: "center",
              }}
            >
              <IconButton
                onClick={loadDashboard}
                title="Refresh dashboard"
              >
                <RefreshIcon />
              </IconButton>

              <Button
                variant="outlined"
                startIcon={<ChatBubbleOutlineIcon />}
                onClick={() => router.push("/chat")}
              >
                Open AI Chat
              </Button>

              <Button
                variant="contained"
                startIcon={<CloudUploadOutlinedIcon />}
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? "Uploading..." : "Upload document"}
              </Button>

              <input
                ref={fileInputRef}
                type="file"
                hidden
                accept=".pdf,.docx,.txt"
                onChange={handleUpload}
              />
            </Stack>
          </Stack>

          {/* NOTIFICATIONS */}

          {pageError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {pageError}
            </Alert>
          )}

          {notice && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {notice}
            </Alert>
          )}

          {uploading && (
            <LinearProgress sx={{ mb: 2 }} />
          )}

          {/* DASHBOARD STATISTICS */}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(3, 1fr)",
              },
              gap: 2,
              mb: 4,
            }}
          >
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography
                color="text.secondary"
                variant="body2"
              >
                Total documents
              </Typography>

              <Typography variant="h4" sx={{ mt: 1 }}>
                {documents.length}
              </Typography>
            </Paper>

            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography
                color="text.secondary"
                variant="body2"
              >
                Indexed documents
              </Typography>

              <Typography variant="h4" sx={{ mt: 1 }}>
                {completedDocuments}
              </Typography>
            </Paper>

            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography
                color="text.secondary"
                variant="body2"
              >
                Conversations
              </Typography>

              <Typography variant="h4" sx={{ mt: 1 }}>
                {conversations.length}
              </Typography>
            </Paper>
          </Box>

          {/* WELCOME BANNER */}

          <Paper
            variant="outlined"
            sx={{
              p: 3,
              mb: 4,
              background:
                "linear-gradient(110deg, #EEF2FF, #F8FAFC)",
            }}
          >
            <Stack
              sx={{
                display: "flex",
                flexDirection: {
                  xs: "column",
                  sm: "row",
                },
                alignItems: {
                  xs: "flex-start",
                  sm: "center",
                },
                gap: 2,
              }}
            >
              <Avatar
                sx={{
                  bgcolor: "primary.main",
                  width: 48,
                  height: 48,
                }}
              >
                <AutoAwesomeIcon />
              </Avatar>

              <Box>
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 700 }}
                >
                  Your knowledge, in one place
                </Typography>

                <Typography color="text.secondary">
                  Upload your documents to build your personal
                  searchable knowledge base.
                </Typography>
              </Box>
            </Stack>
          </Paper>

          {/* ==================== DOCUMENTS ==================== */}

          <Paper
            id="documents-section"
            variant="outlined"
            sx={{
              p: 3,
              mb: 4,
              scrollMarginTop: 24,
            }}
          >
            <Stack
              sx={{
                display: "flex",
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 2,
              }}
            >
              <Box>
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 700 }}
                >
                  My Documents
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  Files uploaded to your knowledge base.
                </Typography>
              </Box>
            </Stack>

            {loading ? (
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  py: 5,
                }}
              >
                <CircularProgress />
              </Box>
            ) : documents.length === 0 ? (
              <Box
                sx={{
                  textAlign: "center",
                  py: 5,
                }}
              >
                <CloudUploadOutlinedIcon
                  sx={{
                    fontSize: 44,
                    color: "text.secondary",
                  }}
                />

                <Typography
                  sx={{
                    mt: 1,
                    fontWeight: 600,
                  }}
                >
                  No documents yet
                </Typography>

                <Typography
                  color="text.secondary"
                  variant="body2"
                >
                  Upload your first PDF, DOCX or TXT file to get started.
                </Typography>

                <Button
                  sx={{ mt: 2 }}
                  variant="outlined"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Upload your first document
                </Button>
              </Box>
            ) : (
              <Stack
                divider={<Divider flexItem />}
                spacing={0}
              >
                {documents.map((item) => (
                  <Stack
                    key={item.id}
                    sx={{
                      display: "flex",
                      flexDirection: {
                        xs: "column",
                        sm: "row",
                      },
                      alignItems: {
                        xs: "flex-start",
                        sm: "center",
                      },
                      gap: 2,
                      py: 2,
                    }}
                  >
                    <DescriptionOutlinedIcon color="action" />

                    <Box
                      sx={{
                        flex: 1,
                        minWidth: 0,
                      }}
                    >
                      <Typography
                        sx={{ fontWeight: 600 }}
                        noWrap
                      >
                        {item.originalFilename}
                      </Typography>

                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        {formatFileSize(item.fileSize)} · Uploaded{" "}
                        {formatDate(item.createdAt)}
                      </Typography>

                      {item.errorMessage && (
                        <Typography
                          variant="caption"
                          color="error"
                          sx={{
                            display: "block",
                          }}
                        >
                          {item.errorMessage}
                        </Typography>
                      )}
                    </Box>

                    <StatusChip status={item.status} />

                    {(item.status === "UPLOADED" ||
                      item.status === "FAILED") && (
                        <Button
                          size="small"
                          variant="outlined"
                          disabled={actionDocumentId === item.id}
                          onClick={() => handleIndex(item.id)}
                        >
                          {actionDocumentId === item.id
                            ? "Indexing..."
                            : "Retry indexing"}
                        </Button>
                      )}

                    <IconButton
                      color="error"
                      title="Delete document"
                      onClick={() => handleDelete(item.id)}
                    >
                      <DeleteOutlineIcon />
                    </IconButton>
                  </Stack>
                ))}
              </Stack>
            )}
          </Paper>

          
{/* ==================== CONVERSATIONS ==================== */}

<Paper
  id="conversations-section"
  variant="outlined"
  sx={{
    p: 3,
    scrollMarginTop: 24,
  }}
>
  {/* Section header */}
  <Stack
    sx={{
      display: "flex",
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      mb: 2,
    }}
  >
    <Box>
      <Typography variant="h6" sx={{ fontWeight: 700 }}>
        Recent Conversations
      </Typography>

      <Typography
        color="text.secondary"
        variant="body2"
      >
        Your recent chats with your personal assistant.
      </Typography>
    </Box>

    <Button
      size="small"
      endIcon={<ArrowForwardIosIcon sx={{ fontSize: "12px !important" }} />}
      onClick={() => router.push("/chat")}
    >
      View all
    </Button>
  </Stack>

  {loading ? (
    <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
      <CircularProgress size={24} />
    </Box>
  ) : conversations.length === 0 ? (
    <Box sx={{ py: 3 }}>
      <Typography color="text.secondary">
        No conversations yet. Start a new conversation with your AI assistant.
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
          onClick={() =>
            router.push(`/chat?conversationId=${conversation.id}`)
          }
          sx={{
            borderRadius: 2,
            mb: 0.5,
            px: 1.5,
            py: 1.5,
            "&:hover": {
              bgcolor: "#F1F5F9",
            },
          }}
        >
          <ListItemIcon sx={{ minWidth: 42 }}>
            <ChatBubbleOutlineIcon color="action" />
          </ListItemIcon>

          <ListItemText
  primary={
    <Typography
      variant="body1"
      sx ={{fontWeight:600}}
      noWrap
    >
      {conversation.title || "New conversation"}
    </Typography>
  }
  secondary={
    <Typography
      variant="caption"
      color="text.secondary"
    >
      Last updated {formatDate(conversation.updatedAt)}
    </Typography>
  }
/>

          <ArrowForwardIosIcon
            sx={{
              fontSize: 15,
              color: "text.secondary",
              ml: 1,
            }}
          />
        </ListItemButton>
      ))}
    </List>
  )}
</Paper>


        </Container>
      </Box>
    </Box>
  );
}
