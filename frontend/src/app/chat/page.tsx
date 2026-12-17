"use client";

import {
    Suspense,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import { useRouter, useSearchParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

import {
    Alert,
    Avatar,
    Box,
    Button,
    ButtonBase,
    CircularProgress,
    Divider,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    IconButton,
    InputAdornment,
    InputBase,
    Paper,
    Stack,
    TextField,
    Tooltip,
    Typography,
    Menu,
    MenuItem,
    ListItemIcon,
    ListItemText,
    Drawer,
    useMediaQuery,
} from "@mui/material";

import { keyframes } from "@emotion/react";

import AddIcon from "@mui/icons-material/Add";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import SendIcon from "@mui/icons-material/Send";
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import SearchIcon from "@mui/icons-material/Search";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import SummarizeOutlinedIcon from "@mui/icons-material/SummarizeOutlined";
import LightbulbOutlinedIcon from "@mui/icons-material/LightbulbOutlined";
import ChecklistIcon from "@mui/icons-material/Checklist";
import HelpOutlineIcon from "@mui/icons-material/HelpOutlineOutlined";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";

import api from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { Brand } from "@/components/AuthShell";
import { chatApi } from "@/lib/chatApi";
import DocumentPreviewDialog, {
    type PreviewTarget,
} from "@/components/documents/DocumentPreviewDialog";
import type {
    Conversation,
    Citation,
    ChatMessage,
    ChatResponse,
} from "@/app/types/chat";

// --------------------------------------------------
// Starter prompts
// --------------------------------------------------

const suggestions = [
    {
        icon: <SummarizeOutlinedIcon />,
        text: "Summarise my most important documents",
    },
    {
        icon: <LightbulbOutlinedIcon />,
        text: "What are the key ideas in my notes?",
    },
    {
        icon: <ChecklistIcon />,
        text: "List the action items in my files",
    },
    {
        icon: <HelpOutlineIcon />,
        text: "Quiz me on what I have uploaded",
    },
];

// --------------------------------------------------
// Animations
// --------------------------------------------------

const dotPulse = keyframes`
    0%, 60%, 100% {
        opacity: 0.3;
        transform: translateY(0);
    }
    30% {
        opacity: 1;
        transform: translateY(-4px);
    }
`;

function TypingIndicator() {
    return (
        <Stack
            sx={{
                flexDirection: "row",
                alignItems: "center",
                gap: 2,
            }}
        >
            <Avatar
                sx={{
                    bgcolor: "primary.main",
                    width: 34,
                    height: 34,
                }}
            >
                <AutoAwesomeIcon fontSize="small" />
            </Avatar>

            <Paper
                variant="outlined"
                sx={{
                    px: 2,
                    py: 1.5,
                    borderRadius: "4px 16px 16px 16px",
                    display: "flex",
                    alignItems: "center",
                    gap: 0.7,
                }}
            >
                <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mr: 0.5 }}
                >
                    Thinking
                </Typography>

                {[0, 1, 2].map((dot) => (
                    <Box
                        key={dot}
                        sx={{
                            width: 6,
                            height: 6,
                            borderRadius: "50%",
                            bgcolor: "primary.main",
                            animation: `${dotPulse} 1.2s infinite`,
                            animationDelay: `${dot * 0.2}s`,
                        }}
                    />
                ))}
            </Paper>
        </Stack>
    );
}

// --------------------------------------------------
// Main Chat Component
// --------------------------------------------------

function ChatContent() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const requestedConversationId =
        searchParams.get("conversationId");

    const logout = useAuthStore((state) => state.logout);
    const user = useAuthStore((state) => state.user);
    const accessToken = useAuthStore((state) => state.accessToken);

    // --------------------------------------------------
    // Responsive layout
    // --------------------------------------------------

    const isMobile = useMediaQuery("(max-width: 768px)");

    const [mobileSidebarOpen, setMobileSidebarOpen] =
        useState(false);

    // --------------------------------------------------
    // Conversation states
    // --------------------------------------------------

    const [conversations, setConversations] =
        useState<Conversation[]>([]);

    const [activeConversationId, setActiveConversationId] =
        useState<string | null>(null);

    const [messages, setMessages] =
        useState<ChatMessage[]>([]);

    const [input, setInput] = useState("");

    // --------------------------------------------------
    // Loading states
    // --------------------------------------------------

    const [loading, setLoading] = useState(true);

    const [messagesLoading, setMessagesLoading] =
        useState(false);

    const [sending, setSending] = useState(false);

    const [creating, setCreating] = useState(false);

    const [error, setError] = useState("");

    // --------------------------------------------------
    // Rename states
    // --------------------------------------------------

    const [renameDialogOpen, setRenameDialogOpen] =
        useState(false);

    const [renameTitle, setRenameTitle] = useState("");

    const [renamingConversation, setRenamingConversation] =
        useState(false);

    const [selectedRenameConversation, setSelectedRenameConversation] =
        useState<Conversation | null>(null);

    // --------------------------------------------------
    // Delete states
    // --------------------------------------------------

    const [deleteDialogOpen, setDeleteDialogOpen] =
        useState(false);

    const [selectedConversation, setSelectedConversation] =
        useState<Conversation | null>(null);

    const [deleting, setDeleting] = useState(false);

    // --------------------------------------------------
    // Context menu
    // --------------------------------------------------

    const [contextMenu, setContextMenu] = useState<{
        mouseX: number;
        mouseY: number;
    } | null>(null);

    const bottomRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    // Sidebar search and copy button
    const [search, setSearch] = useState("");
    const [copiedId, setCopiedId] = useState<string | null>(null);

    // Document opened from a citation.
    const [previewTarget, setPreviewTarget] =
        useState<PreviewTarget | null>(null);

    const [profileMenuAnchor, setProfileMenuAnchor] =
        useState<null | HTMLElement>(null);

    //profile settings menu states

    const profileMenuOpen = Boolean(profileMenuAnchor);

    const handleProfileMenuOpen = (
        event: React.MouseEvent<HTMLElement>
    ) => {
        setProfileMenuAnchor(event.currentTarget);
    };

    const handleProfileMenuClose = () => {
        setProfileMenuAnchor(null);
    };

    // Prevent stale conversation responses from
    // overwriting the currently selected conversation.
    const messageRequestId = useRef(0);
    const activeConversationIdRef = useRef<string | null>(null);

    useEffect(() => {
        activeConversationIdRef.current = activeConversationId;
    }, [activeConversationId]);

    // --------------------------------------------------
    // Helpers
    // --------------------------------------------------

    const scrollToBottom = useCallback(() => {
        bottomRef.current?.scrollIntoView({
            behavior: "smooth",
        });
    }, []);

    const getErrorMessage = (
        err: unknown,
        fallback: string
    ) => {
        const error = err as {
            response?: {
                data?: {
                    message?: string;
                };
            };
        };

        return error.response?.data?.message || fallback;
    };

    const handleCopy = async (message: ChatMessage) => {
        try {
            await navigator.clipboard.writeText(message.content);
            setCopiedId(message.id);
            setTimeout(() => setCopiedId(null), 1500);
        } catch {
            setError("Unable to copy the answer.");
        }
    };

    const handleSuggestion = (text: string) => {
        setInput(text);
        inputRef.current?.focus();
    };

    const filteredConversations = conversations.filter((conversation) =>
        (conversation.title || "New conversation")
            .toLowerCase()
            .includes(search.trim().toLowerCase())
    );

    // --------------------------------------------------
    // Fetch conversations
    // --------------------------------------------------

    const loadConversations = useCallback(async () => {
        const data = await chatApi.getConversations();

        setConversations(data);

        return data;
    }, []);

    // --------------------------------------------------
    // Fetch messages
    // --------------------------------------------------

    const loadMessages = useCallback(
        async (conversationId: string) => {
            const requestId = ++messageRequestId.current;

            setError("");
            setActiveConversationId(conversationId);
            activeConversationIdRef.current = conversationId;
            setMessages([]);
            setMessagesLoading(true);

            try {
                const data = await chatApi.getMessages(conversationId);

                // Ignore outdated requests.
                if (requestId !== messageRequestId.current) {
                    return;
                }

                setMessages(data);
            } catch (err: unknown) {
                if (requestId !== messageRequestId.current) {
                    return;
                }

                setError(
                    getErrorMessage(
                        err,
                        "Unable to load conversation messages."
                    )
                );
            } finally {
                if (requestId === messageRequestId.current) {
                    setMessagesLoading(false);
                }
            }
        },
        []
    );

    // --------------------------------------------------
    // Select conversation
    // --------------------------------------------------

    const handleSelectConversation = (
        conversationId: string
    ) => {
        loadMessages(conversationId);

        router.replace(
            `/chat?conversationId=${conversationId}`,
            { scroll: false }
        );

        // Close mobile sidebar after selecting a conversation.
        setMobileSidebarOpen(false);
    };

    // --------------------------------------------------
    // Rename conversation
    // --------------------------------------------------

    const handleRenameConversation = async () => {
        if (!selectedRenameConversation) return;

        const trimmedTitle = renameTitle.trim();

        if (!trimmedTitle || trimmedTitle.length > 200) {
            return;
        }

        try {
            setRenamingConversation(true);

            const data = await chatApi.renameConversation(
                selectedRenameConversation.id,
                {
                    title: trimmedTitle,
                }
            );

            const updatedConversation = data;

            setConversations((previous) =>
                previous.map((conversation) =>
                    conversation.id === updatedConversation.id
                        ? updatedConversation
                        : conversation
                )
            );

            setRenameDialogOpen(false);
            setSelectedRenameConversation(null);
            setRenameTitle("");
        } catch (err: unknown) {
            setError(
                getErrorMessage(
                    err,
                    "Unable to rename conversation."
                )
            );
        } finally {
            setRenamingConversation(false);
        }
    };

    // --------------------------------------------------
    // Context menu
    // --------------------------------------------------

    const handleContextMenu = (
        event: React.MouseEvent<HTMLDivElement>
    ) => {
        event.preventDefault();

        setContextMenu({
            mouseX: event.clientX + 2,
            mouseY: event.clientY - 6,
        });
    };

    const handleCloseContextMenu = () => {
        setContextMenu(null);
    };

    // --------------------------------------------------
    // Close chat
    // --------------------------------------------------

    const handleCloseChat = () => {
        setContextMenu(null);

        messageRequestId.current++;

        setActiveConversationId(null);
        setMessages([]);
        setInput("");
        setError("");
        setMessagesLoading(false);

        router.replace("/chat", {
            scroll: false,
        });
    };

    // --------------------------------------------------
    // Initialize chat
    // --------------------------------------------------

    // Load the conversation list once on mount.
useEffect(() => {
    if (!localStorage.getItem("accessToken")) {
        router.replace("/login");
        return;
    }

    let cancelled = false;

    const initialize = async () => {
        try {
            await loadConversations();
        } catch (err: unknown) {
            if (!cancelled) {
                setError(
                    getErrorMessage(err, "Unable to load your conversations.")
                );
            }
        } finally {
            if (!cancelled) {
                setLoading(false);
            }
        }
    };

    initialize();

    return () => {
        cancelled = true;
    };
}, [loadConversations, router]);

// Open the conversation named in the URL (deep links, browser back/forward).
useEffect(() => {
    if (loading || !requestedConversationId) return;

    // Already showing this conversation (just created it, or clicked it
    // in the sidebar), so don't reload and wipe the current messages.
    if (requestedConversationId === activeConversationIdRef.current) return;

    const exists = conversations.some(
        (item) => item.id === requestedConversationId
    );

    if (exists) {
        loadMessages(requestedConversationId);
    } else {
        setError("Conversation not found.");
    }
}, [loading, requestedConversationId, conversations, loadMessages]);

    // --------------------------------------------------
    // Scroll on new messages
    // --------------------------------------------------

    useEffect(() => {
        scrollToBottom();
    }, [messages, sending, scrollToBottom]);

    // --------------------------------------------------
    // Create new conversation
    // --------------------------------------------------

    const createConversation = () => {
        messageRequestId.current++;

        setActiveConversationId(null);
        setMessages([]);
        setInput("");
        setError("");
        setMessagesLoading(false);
        setMobileSidebarOpen(false);

        router.replace("/chat", {
            scroll: false,
        });
    };

    // --------------------------------------------------
    // Delete conversation
    // --------------------------------------------------

    const handleDeleteClick = (
        event: React.MouseEvent,
        conversation: Conversation
    ) => {
        event.stopPropagation();

        setSelectedConversation(conversation);
        setDeleteDialogOpen(true);
    };

    const handleCloseDeleteDialog = () => {
        if (deleting) return;

        setDeleteDialogOpen(false);
        setSelectedConversation(null);
    };

    const handleDeleteConversation = async () => {
        if (!selectedConversation || deleting) return;

        const conversationId = selectedConversation.id;

        setDeleting(true);
        setError("");

        try {
            await chatApi.deleteConversation(conversationId);

            setConversations((previous) =>
                previous.filter(
                    (conversation) =>
                        conversation.id !== conversationId
                )
            );

            if (activeConversationId === conversationId) {
                messageRequestId.current++;

                setActiveConversationId(null);
                setMessages([]);
                setInput("");
                setMessagesLoading(false);

                router.replace("/chat", {
                    scroll: false,
                });
            }

            setDeleteDialogOpen(false);
            setSelectedConversation(null);
        } catch (err: unknown) {
            setError(
                getErrorMessage(
                    err,
                    "Unable to delete conversation. Please try again."
                )
            );
        } finally {
            setDeleting(false);
        }
    };

    // --------------------------------------------------
    // Send message
    // --------------------------------------------------

    const sendMessage = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        const question = input.trim();

        if (!question || sending) return;

        const previousMessages = messages;

        setInput("");
        setError("");
        setSending(true);

        const userMessage: ChatMessage = {
            id: crypto.randomUUID(),
            role: "USER",
            content: question,
            createdAt: new Date().toISOString(),
        };

        setMessages((previous) => [
            ...previous,
            userMessage,
        ]);

        let conversationId = activeConversationId;

        try {
            // Create conversation only on first message.
            if (!conversationId) {
                setCreating(true);

                const conversationResponseData =
                    await chatApi.createConversation(
                        {
                            title:
                                question.length > 50
                                    ? `${question.substring(0, 50)}...`
                                    : question,
                        }
                    );

                const newConversation =
                    conversationResponseData;

                conversationId = newConversation.id;
                activeConversationIdRef.current = conversationId;

                setActiveConversationId(conversationId);

                setConversations((previous) => [
                    newConversation,
                    ...previous.filter(
                        (item) => item.id !== newConversation.id
                    ),
                ]);

                router.replace(
                    `/chat?conversationId=${conversationId}`,
                    { scroll: false }
                );
            }

            // Send message to backend.
            const data = await chatApi.sendMessage(conversationId,
                {
                    message: question,
                }
            );

            const assistantMessage: ChatMessage = {
                id: data.messageId,
                role: "ASSISTANT",
                content: data.answer,
                createdAt: data.createdAt,
                citations: data.citations,
            };

            setMessages((previous) => [
                ...previous,
                assistantMessage,
            ]);

            await loadConversations();

        } catch (err: unknown) {
            setError(
                getErrorMessage(
                    err,
                    "Unable to get a response. Please try again."
                )
            );

            setMessages(previousMessages);
            setInput(question);

        } finally {
            setSending(false);
            setCreating(false);
        }
    };

    // --------------------------------------------------
    // Logout
    // --------------------------------------------------

    const handleLogout = () => {
    // Invalidate any in-flight message request.
    messageRequestId.current++;
    activeConversationIdRef.current = null;

    // Wipe the previous user's data from this (preserved) page.
    setConversations([]);
    setActiveConversationId(null);
    setMessages([]);
    setInput("");
    setSearch("");
    setError("");
    setMessagesLoading(false);
    setLoading(true); // the init effect sets it back to false after loading

    logout();
    router.replace("/login");
};

    // --------------------------------------------------
    // Sidebar content
    // --------------------------------------------------

    const sidebarContent = (
        <Box
            sx={{
                width: 280,
                height: "100%",
                bgcolor: "#FFFFFF",
                display: "flex",
                flexDirection: "column",
            }}
        >
            {/* Sidebar header */}
            <Box sx={{ px: 2, pt: 2.5, pb: 1.5 }}>
                <Box
                    sx={{
                        px: 1,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                    }}
                >
                    <Brand />

                    {isMobile && (
                        <IconButton
                            onClick={() => setMobileSidebarOpen(false)}
                            aria-label="Close sidebar"
                        >
                            <CloseIcon />
                        </IconButton>
                    )}
                </Box>

                <Button
                    fullWidth
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={createConversation}
                    sx={{ mt: 2.5 }}
                >
                    New conversation
                </Button>

                <Box
                    sx={{
                        mt: 1.5,
                        px: 1.5,
                        py: 0.5,
                        borderRadius: "10px",
                        border: 1,
                        borderColor: "divider",
                        bgcolor: "#F8FAFC",
                        "&:focus-within": { borderColor: "primary.main" },
                    }}
                >
                    <InputBase
                        fullWidth
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search conversations"
                        inputProps={{ "aria-label": "Search conversations" }}
                        startAdornment={
                            <InputAdornment position="start">
                                <SearchIcon fontSize="small" />
                            </InputAdornment>
                        }
                        sx={{ fontSize: 14 }}
                    />
                </Box>
            </Box>

            {/* Conversation history */}
            <Box sx={{ flex: 1, overflowY: "auto", px: 2, pb: 1 }}>
                {loading ? (
                    <Box sx={{ display: "grid", placeItems: "center", py: 5 }}>
                        <CircularProgress size={24} />
                    </Box>
                ) : (
                    <>
                        {filteredConversations.map((conversation) => {
                            const active =
                                activeConversationId === conversation.id;

                            return (
                                <Box
                                    key={conversation.id}
                                    sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        mb: 0.5,
                                        pr: 0.5,
                                        borderRadius: "10px",
                                        bgcolor: active
                                            ? "primary.light"
                                            : "transparent",
                                        "&:hover": {
                                            bgcolor: active
                                                ? "primary.light"
                                                : "#F1F5F9",
                                        },
                                    }}
                                >
                                    <ButtonBase
                                        onClick={() =>
                                            handleSelectConversation(
                                                conversation.id
                                            )
                                        }
                                        sx={{
                                            flex: 1,
                                            minWidth: 0,
                                            display: "block",
                                            textAlign: "left",
                                            px: 1.5,
                                            py: 1,
                                            borderRadius: "10px",
                                        }}
                                    >
                                        <Typography
                                            variant="body2"
                                            noWrap
                                            sx={{
                                                fontWeight: 600,
                                                color: active
                                                    ? "primary.main"
                                                    : "text.primary",
                                            }}
                                        >
                                            {conversation.title ||
                                                "New conversation"}
                                        </Typography>
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            {new Date(
                                                conversation.updatedAt
                                            ).toLocaleDateString("en-IN", {
                                                day: "numeric",
                                                month: "short",
                                            })}
                                        </Typography>
                                    </ButtonBase>

                                    <IconButton
                                        size="small"
                                        aria-label="Rename conversation"
                                        title="Rename conversation"
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            setSelectedRenameConversation(
                                                conversation
                                            );
                                            setRenameTitle(
                                                conversation.title || ""
                                            );
                                            setRenameDialogOpen(true);
                                        }}
                                    >
                                        <EditOutlinedIcon sx={{ fontSize: 17 }} />
                                    </IconButton>

                                    <IconButton
                                        size="small"
                                        title="Delete conversation"
                                        aria-label={`Delete ${conversation.title || "conversation"}`}
                                        onClick={(event) =>
                                            handleDeleteClick(
                                                event,
                                                conversation
                                            )
                                        }
                                        sx={{
                                            "&:hover": {
                                                color: "error.main",
                                                bgcolor: "#FEE2E2",
                                            },
                                        }}
                                    >
                                        <DeleteOutlineIcon sx={{ fontSize: 17 }} />
                                    </IconButton>
                                </Box>
                            );
                        })}

                        {filteredConversations.length === 0 && (
                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ px: 1, py: 2, textAlign: "center" }}
                            >
                                {conversations.length === 0
                                    ? "No conversations yet."
                                    : "No matching conversations."}
                            </Typography>
                        )}
                    </>
                )}
            </Box>

            {/* User profile */}
            <Box sx={{ p: 2 }}>
                <ButtonBase
                    onClick={handleProfileMenuOpen}
                    sx={{
                        width: "100%",
                        display: "flex",
                        textAlign: "left",
                        gap: 1.25,
                        p: 1.25,
                        border: 1,
                        borderColor: "divider",
                        borderRadius: "12px",
                        "&:hover": { bgcolor: "action.hover" },
                    }}
                >
                    <Avatar sx={{ width: 36, height: 36, bgcolor: "primary.main" }}>
                        {user?.name?.charAt(0)?.toUpperCase() || "U"}
                    </Avatar>

                    <Box sx={{ flex: 1, minWidth: 0 }}>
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

                    <ExpandLessIcon
                        sx={{
                            fontSize: 20,
                            color: "text.secondary",
                            transform: profileMenuOpen ? "rotate(180deg)" : "none",
                            transition: "transform 0.2s",
                        }}
                    />
                </ButtonBase>

                <Menu
                    anchorEl={profileMenuAnchor}
                    open={profileMenuOpen}
                    onClose={handleProfileMenuClose}
                    anchorOrigin={{ vertical: "top", horizontal: "left" }}
                    transformOrigin={{ vertical: "bottom", horizontal: "left" }}
                    slotProps={{
                        paper: {
                            sx: {
                                width: 250,
                                mb: 1,
                                borderRadius: "12px",
                                border: 1,
                                borderColor: "divider",
                                boxShadow: 4,
                            },
                        },
                    }}
                >
                    <MenuItem
                        onClick={() => {
                            handleProfileMenuClose();
                            router.push("/settings");
                        }}
                        sx={{ py: 1.2 }}
                    >
                        <ListItemIcon>
                            <SettingsOutlinedIcon fontSize="small" />
                        </ListItemIcon>
                        <ListItemText>Personalization Settings</ListItemText>
                    </MenuItem>

                    <Divider />

                    <MenuItem
                        onClick={() => {
                            handleProfileMenuClose();
                            handleLogout();
                        }}
                        sx={{ py: 1.2, color: "error.main" }}
                    >
                        <ListItemIcon>
                            <LogoutOutlinedIcon fontSize="small" color="error" />
                        </ListItemIcon>
                        <ListItemText>Log out</ListItemText>
                    </MenuItem>
                </Menu>
            </Box>
        </Box>
    );

    if (!accessToken) {
        return (
            <Box sx={{ display: "grid", placeItems: "center", height: "100dvh" }}>
                <CircularProgress />
            </Box>
        );
    }

    // --------------------------------------------------
    // Render
    // --------------------------------------------------

    return (
        <Box
            sx={{
                display: "flex",
                height: "100dvh",
                minHeight: 0,
                overflow: "hidden",
                bgcolor: "#F8FAFC",
            }}
        >
            {/* Desktop permanent sidebar */}
            {!isMobile && (
                <Box sx={{ flexShrink: 0, borderRight: "1px solid #E2E8F0" }}>
                    {sidebarContent}
                </Box>
            )}

            {/* Mobile temporary sidebar. Rendered only on mobile, so the
                sidebar (and its profile menu) never exists twice. */}
            {isMobile && (
                <Drawer
                    anchor="left"
                    open={mobileSidebarOpen}
                    onClose={() => setMobileSidebarOpen(false)}
                    slotProps={{ paper: { sx: { width: 280, border: "none" } } }}
                >
                    {sidebarContent}
                </Drawer>
            )}

            {/* Main chat area */}
            <Box
                sx={{
                    flex: 1,
                    minWidth: 0,
                    minHeight: 0,
                    display: "flex",
                    flexDirection: "column",
                }}
            >
                {/* Header */}
                <Box
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        px: { xs: 1.5, sm: 3 },
                        py: 1.5,
                        bgcolor: "#FFFFFF",
                        borderBottom: "1px solid #E2E8F0",
                        flexShrink: 0,
                    }}
                >
                    {isMobile && (
                        <IconButton
                            onClick={() => setMobileSidebarOpen(true)}
                            edge="start"
                            aria-label="Open conversation sidebar"
                        >
                            <MenuIcon />
                        </IconButton>
                    )}

                    <IconButton
                        onClick={() => router.push("/")}
                        aria-label="Go back"
                    >
                        <ArrowBackIcon />
                    </IconButton>

                    <Box sx={{ minWidth: 0 }}>
                        <Typography noWrap sx={{ fontWeight: 700 }}>
                            {conversations.find(
                                (item) => item.id === activeConversationId
                            )?.title || "AI Assistant"}
                        </Typography>
                        <Typography
                            variant="caption"
                            color="text.secondary"
                            noWrap
                            sx={{ display: "block" }}
                        >
                            Ask questions about your uploaded documents
                        </Typography>
                    </Box>
                </Box>

                {/* Error message */}
                {error && (
                    <Alert
                        severity="error"
                        sx={{ m: 2, mb: 0, flexShrink: 0 }}
                        onClose={() => setError("")}
                    >
                        {error}
                    </Alert>
                )}

                {/* Messages area */}
                <Box
                    onContextMenu={handleContextMenu}
                    sx={{
                        flex: 1,
                        minHeight: 0,
                        overflowY: "auto",
                        px: { xs: 1.5, sm: 3 },
                        py: 4,
                    }}
                >
                    <Box sx={{ maxWidth: 850, mx: "auto" }}>
                        {loading || messagesLoading ? (
                            <Stack sx={{ alignItems: "center", gap: 2, py: 8 }}>
                                <CircularProgress />
                                <Typography variant="body2" color="text.secondary">
                                    {loading
                                        ? "Loading your chat..."
                                        : "Loading conversation history..."}
                                </Typography>
                            </Stack>
                        ) : !activeConversationId && messages.length === 0 ? (
                            /* New conversation welcome screen */
                            <Box sx={{ textAlign: "center", py: { xs: 2, sm: 7 } }}>
                                <Box
                                    sx={{
                                        width: 64,
                                        height: 64,
                                        mx: "auto",
                                        mb: 3,
                                        borderRadius: "20px",
                                        display: "grid",
                                        placeItems: "center",
                                        color: "#fff",
                                        background:
                                            "linear-gradient(135deg, #312E81, #6366F1)",
                                    }}
                                >
                                    <AutoAwesomeIcon sx={{ fontSize: 32 }} />
                                </Box>

                                <Typography
                                    variant="h4"
                                    sx={{ fontSize: { xs: "1.6rem", sm: "2.125rem" } }}
                                >
                                    What can I help you with?
                                </Typography>

                                <Typography
                                    color="text.secondary"
                                    sx={{ mt: 1.5, maxWidth: 480, mx: "auto" }}
                                >
                                    Ask questions about your uploaded documents
                                    and get answers with sources.
                                </Typography>

                                <Box
                                    sx={{
                                        mt: 4,
                                        display: "grid",
                                        gap: 1.5,
                                        gridTemplateColumns: {
                                            xs: "1fr",
                                            sm: "1fr 1fr",
                                        },
                                    }}
                                >
                                    {suggestions.map((suggestion) => (
                                        <ButtonBase
                                            key={suggestion.text}
                                            onClick={() =>
                                                handleSuggestion(suggestion.text)
                                            }
                                            sx={{
                                                display: "flex",
                                                justifyContent: "flex-start",
                                                textAlign: "left",
                                                gap: 1.5,
                                                p: 2,
                                                bgcolor: "#fff",
                                                border: 1,
                                                borderColor: "divider",
                                                borderRadius: "12px",
                                                color: "primary.main",
                                                "&:hover": {
                                                    borderColor: "primary.main",
                                                    bgcolor: "primary.light",
                                                },
                                            }}
                                        >
                                            {suggestion.icon}
                                            <Typography
                                                variant="body2"
                                                color="text.primary"
                                            >
                                                {suggestion.text}
                                            </Typography>
                                        </ButtonBase>
                                    ))}
                                </Box>
                            </Box>
                        ) : messages.length === 0 ? (
                            /* Empty existing conversation */
                            <Box sx={{ textAlign: "center", py: 12, px: 2 }}>
                                <AutoAwesomeIcon
                                    color="primary"
                                    sx={{ fontSize: 44, mb: 2 }}
                                />
                                <Typography variant="h5">
                                    What would you like to know?
                                </Typography>
                                <Typography color="text.secondary" sx={{ mt: 1 }}>
                                    Ask a question about your personal knowledge base.
                                </Typography>
                            </Box>
                        ) : (
                            /* Conversation messages */
                            <Stack sx={{ gap: 3 }}>
                                {messages.map((message) => {
                                    const isUser = message.role === "USER";

                                    return (
                                        <Box
                                            key={message.id}
                                            sx={{
                                                display: "flex",
                                                justifyContent: isUser
                                                    ? "flex-end"
                                                    : "flex-start",
                                                alignItems: "flex-start",
                                                gap: 1.5,
                                            }}
                                        >
                                            {!isUser && (
                                                <Avatar
                                                    sx={{
                                                        width: 34,
                                                        height: 34,
                                                        bgcolor: "primary.main",
                                                    }}
                                                >
                                                    <AutoAwesomeIcon fontSize="small" />
                                                </Avatar>
                                            )}

                                            <Box
                                                sx={{
                                                    minWidth: 0,
                                                    maxWidth: { xs: "85%", sm: "75%" },
                                                    display: "flex",
                                                    flexDirection: "column",
                                                    alignItems: isUser
                                                        ? "flex-end"
                                                        : "flex-start",
                                                }}
                                            >
                                                <Box
                                                    sx={{
                                                        maxWidth: "100%",
                                                        px: 2,
                                                        py: 1.5,
                                                        lineHeight: 1.7,
                                                        overflowWrap: "anywhere",
                                                        borderRadius: isUser
                                                            ? "16px 4px 16px 16px"
                                                            : "4px 16px 16px 16px",
                                                        bgcolor: isUser
                                                            ? "primary.main"
                                                            : "#FFFFFF",
                                                        color: isUser
                                                            ? "#FFFFFF"
                                                            : "text.primary",
                                                        border: isUser ? 0 : 1,
                                                        borderColor: "divider",
                                                        "& a": {
                                                            color: isUser
                                                                ? "#FFFFFF"
                                                                : "primary.main",
                                                        },
                                                        "& > :first-of-type": { mt: 0 },
                                                        "& > :last-child": { mb: 0 },
                                                        "& pre": {
                                                            overflowX: "auto",
                                                            p: 2,
                                                            borderRadius: "10px",
                                                            bgcolor: isUser
                                                                ? "rgba(255,255,255,0.15)"
                                                                : "#F1F5F9",
                                                        },
                                                        "& code": {
                                                            overflowWrap: "anywhere",
                                                        },
                                                        "& table": {
                                                            display: "block",
                                                            overflowX: "auto",
                                                            borderCollapse: "collapse",
                                                            width: "100%",
                                                        },
                                                        "& th, & td": {
                                                            border: "1px solid #CBD5E1",
                                                            p: 1,
                                                            textAlign: "left",
                                                        },
                                                        "& img": { maxWidth: "100%" },
                                                    }}
                                                >
                                                    <ReactMarkdown
                                                        remarkPlugins={[remarkGfm, remarkMath]}
                                                        rehypePlugins={[rehypeKatex]}
                                                    >
                                                        {message.content}
                                                    </ReactMarkdown>
                                                </Box>

                                                {/* Citations */}
                                                {message.citations &&
                                                    message.citations.length > 0 && (
                                                        <Box
                                                            sx={{
                                                                mt: 1,
                                                                display: "flex",
                                                                flexWrap: "wrap",
                                                                alignItems: "center",
                                                                gap: 1,
                                                            }}
                                                        >
                                                            <Typography
                                                                variant="caption"
                                                                color="text.secondary"
                                                                sx={{ fontWeight: 700 }}
                                                            >
                                                                SOURCES
                                                            </Typography>

                                                            {message.citations.map(
                                                                (citation, index) => (
                                                                    <ButtonBase
                                                                        key={`${citation.documentId}-${citation.pageNumber}-${index}`}
                                                                        onClick={() =>
                                                                            setPreviewTarget({
                                                                                id: citation.documentId,
                                                                                filename: citation.filename,
                                                                                pageNumber: citation.pageNumber,
                                                                            })
                                                                        }
                                                                        title="Open document"
                                                                        aria-label={`Open ${citation.filename}${
                                                                            citation.pageNumber != null
                                                                                ? ` page ${citation.pageNumber}`
                                                                                : ""
                                                                        }`}
                                                                        sx={{
                                                                            display: "flex",
                                                                            alignItems: "center",
                                                                            gap: 0.5,
                                                                            px: 1.25,
                                                                            py: 0.5,
                                                                            borderRadius: "10px",
                                                                            color: "primary.dark",
                                                                            bgcolor: "primary.light",
                                                                            cursor: "pointer",
                                                                            "&:hover": { bgcolor: "#E0E7FF" },
                                                                        }}
                                                                    >
                                                                        <DescriptionOutlinedIcon
                                                                            sx={{ fontSize: 14 }}
                                                                        />
                                                                        <Typography variant="caption">
                                                                            {citation.filename}
                                                                            {citation.pageNumber != null
                                                                                ? ` · Page ${citation.pageNumber}`
                                                                                : ""}
                                                                        </Typography>
                                                                    </ButtonBase>
                                                                )
                                                            )}
                                                        </Box>
                                                    )}

                                                {!isUser && (
                                                    <Tooltip
                                                        title={
                                                            copiedId === message.id
                                                                ? "Copied"
                                                                : "Copy answer"
                                                        }
                                                    >
                                                        <IconButton
                                                            size="small"
                                                            aria-label="Copy answer"
                                                            onClick={() => handleCopy(message)}
                                                            sx={{ mt: 0.5 }}
                                                        >
                                                            {copiedId === message.id ? (
                                                                <CheckIcon
                                                                    color="success"
                                                                    sx={{ fontSize: 16 }}
                                                                />
                                                            ) : (
                                                                <ContentCopyIcon sx={{ fontSize: 16 }} />
                                                            )}
                                                        </IconButton>
                                                    </Tooltip>
                                                )}
                                            </Box>
                                        </Box>
                                    );
                                })}

                                {/* AI typing indicator */}
                                {sending && <TypingIndicator />}
                            </Stack>
                        )}

                        <div ref={bottomRef} />
                    </Box>
                </Box>

                {/* Message composer */}
                <Box sx={{ px: { xs: 1.5, sm: 3 }, pb: 1.5, pt: 1, flexShrink: 0 }}>
                    <Box
                        component="form"
                        onSubmit={sendMessage}
                        sx={{ maxWidth: 850, mx: "auto" }}
                    >
                        <Paper
                            variant="outlined"
                            sx={{
                                display: "flex",
                                alignItems: "flex-end",
                                gap: 1,
                                p: 1,
                                pl: 2,
                                borderRadius: "20px",
                                boxShadow: "0 4px 16px rgba(15,23,42,0.06)",
                                "&:focus-within": { borderColor: "primary.main" },
                            }}
                        >
                            <InputBase
                                fullWidth
                                multiline
                                maxRows={5}
                                inputRef={inputRef}
                                inputProps={{ "aria-label": "Message" }}
                                sx={{ py: 1 }}
                                placeholder={
                                    activeConversationId
                                        ? "Ask a follow-up question..."
                                        : "Ask anything about your documents..."
                                }
                                value={input}
                                onChange={(event) => setInput(event.target.value)}
                                disabled={sending || creating || loading}
                                onKeyDown={(event) => {
                                    if (
                                        event.key === "Enter" &&
                                        !event.shiftKey &&
                                        !event.nativeEvent.isComposing
                                    ) {
                                        event.preventDefault();
                                        event.currentTarget
                                            .closest("form")
                                            ?.requestSubmit();
                                    }
                                }}
                            />

                            <IconButton
                                type="submit"
                                aria-label="Send message"
                                disabled={
                                    !input.trim() || sending || creating || loading
                                }
                                sx={{
                                    width: 40,
                                    height: 40,
                                    flexShrink: 0,
                                    color: "#FFFFFF",
                                    bgcolor: "primary.main",
                                    "&:hover": { bgcolor: "primary.dark" },
                                    "&.Mui-disabled": {
                                        bgcolor: "#E2E8F0",
                                        color: "#94A3B8",
                                    },
                                }}
                            >
                                <SendIcon fontSize="small" />
                            </IconButton>
                        </Paper>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: "block", textAlign: "center", mt: 1 }}
                        >
                            AI responses may be inaccurate. Verify important
                            information against the cited documents.
                        </Typography>
                    </Box>
                </Box>
            </Box>

            {/* ------------------------------------------ */}
            {/* Context menu */}
            {/* ------------------------------------------ */}

            <Menu
                open={contextMenu !== null}
                onClose={handleCloseContextMenu}
                anchorReference="anchorPosition"
                anchorPosition={
                    contextMenu !== null
                        ? {
                            top: contextMenu.mouseY,
                            left: contextMenu.mouseX,
                        }
                        : undefined
                }
            >
                <MenuItem
                    onClick={handleCloseChat}
                    disabled={!activeConversationId}
                    sx={{
                        fontSize: 14,
                        minWidth: 140,
                        color: "text.primary",
                        "&:hover": {
                            bgcolor: "#EEF2FF",
                        },
                    }}
                >
                    Close Chat
                </MenuItem>
            </Menu>

            {/* ------------------------------------------ */}
            {/* Rename dialog */}
            {/* ------------------------------------------ */}

            <Dialog
                open={renameDialogOpen}
                onClose={() => {
                    if (!renamingConversation) {
                        setRenameDialogOpen(false);
                        setSelectedRenameConversation(null);
                    }
                }}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle>
                    Rename conversation
                </DialogTitle>

                <DialogContent>
                    <TextField
                        autoFocus
                        fullWidth
                        margin="dense"
                        label="Conversation title"
                        value={renameTitle}
                        onChange={(event) =>
                            setRenameTitle(event.target.value)
                        }
                        slotProps={{
                            htmlInput: {
                                maxLength: 200,
                            },
                        }}
                        onKeyDown={(event) => {
                            if (event.key === "Enter") {
                                event.preventDefault();
                                handleRenameConversation();
                            }
                        }}
                    />
                </DialogContent>

                <DialogActions>
                    <Button
                        onClick={() => {
                            setRenameDialogOpen(false);
                            setSelectedRenameConversation(null);
                        }}
                        disabled={renamingConversation}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="contained"
                        onClick={handleRenameConversation}
                        disabled={
                            renamingConversation ||
                            !renameTitle.trim() ||
                            renameTitle.trim().length > 200
                        }
                    >
                        {renamingConversation ? "Saving..." : "Save"}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* ------------------------------------------ */}
            {/* Delete confirmation dialog */}
            {/* ------------------------------------------ */}

            <Dialog
                open={deleteDialogOpen}
                onClose={handleCloseDeleteDialog}
                maxWidth="xs"
                fullWidth
            >
                <DialogTitle sx={{ fontWeight: 700 }}>
                    Delete conversation?
                </DialogTitle>

                <DialogContent>
                    <DialogContentText>
                        Are you sure you want to delete{" "}
                        <strong>
                            {selectedConversation?.title ||
                                "this conversation"}
                        </strong>
                        ? All messages in this conversation will be
                        permanently deleted. This action cannot be undone.
                    </DialogContentText>
                </DialogContent>

                <DialogActions sx={{ px: 3, pb: 2.5 }}>
                    <Button
                        onClick={handleCloseDeleteDialog}
                        color="inherit"
                        disabled={deleting}
                    >
                        Cancel
                    </Button>

                    <Button
                        onClick={handleDeleteConversation}
                        variant="contained"
                        color="error"
                        disabled={deleting}
                        startIcon={
                            deleting ? (
                                <CircularProgress
                                    size={16}
                                    color="inherit"
                                />
                            ) : (
                                <DeleteOutlineIcon />
                            )
                        }
                    >
                        {deleting ? "Deleting..." : "Delete"}
                    </Button>
                </DialogActions>
            </Dialog>

            <DocumentPreviewDialog
                target={previewTarget}
                onClose={() => setPreviewTarget(null)}
            />
        </Box>
    );
}

// --------------------------------------------------
// Next.js Suspense boundary
// --------------------------------------------------

export default function ChatPage() {
    return (
        <Suspense
            fallback={
                <Box
                    sx={{
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        minHeight: "100vh",
                    }}
                >
                    <CircularProgress />
                </Box>
            }
        >
            <ChatContent />
        </Suspense>
    );
}