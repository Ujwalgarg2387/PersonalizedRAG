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
    CircularProgress,
    Divider,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    IconButton,
    Paper,
    Stack,
    TextField,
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
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import LogoutIcon from "@mui/icons-material/Logout";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import Link from "next/link";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";

import api from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { chatApi } from "@/lib/chatApi";
import type {
    Conversation,
    Citation,
    ChatMessage,
    ChatResponse,
} from "@/app/types/chat";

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
                    borderRadius: 3,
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

            <Box sx={{ p: 2.5 }}>
                <Stack
                    sx={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                    }}
                >
                    <Stack
                        sx={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 1,
                        }}
                    >
                        <AutoAwesomeIcon color="primary" />

                        <Typography
                            variant="h6"
                            sx={{ fontWeight: 700 }}
                        >
                            Personal AI
                        </Typography>
                    </Stack>

                    {isMobile && (
                        <IconButton
                            onClick={() =>
                                setMobileSidebarOpen(false)
                            }
                            aria-label="Close sidebar"
                        >
                            <CloseIcon />
                        </IconButton>
                    )}
                </Stack>

                <Button
                    fullWidth
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={createConversation}
                    sx={{ mt: 3 }}
                >
                    New conversation
                </Button>
            </Box>

            <Divider />

            <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                    px: 2.5,
                    py: 2,
                    fontWeight: 700,
                }}
            >
                YOUR CONVERSATIONS
            </Typography>

            {/* Conversation history */}

            <Box
                sx={{
                    flex: 1,
                    overflowY: "auto",
                    px: 1.5,
                }}
            >
                {loading ? (
                    <Stack
                        sx={{
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 1.5,
                            py: 5,
                        }}
                    >
                        <CircularProgress size={24} />

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Loading conversations...
                        </Typography>
                    </Stack>
                ) : (
                    <>
                        {conversations.map((conversation) => (
                            <Stack
                                key={conversation.id}
                                sx={{
                                    flexDirection: "row",
                                    mb: 0.5,
                                    alignItems: "center",
                                    borderRadius: 2,
                                    gap: 0.5,
                                    bgcolor:
                                        activeConversationId === conversation.id
                                            ? "#EEF2FF"
                                            : "transparent",
                                    "&:hover": {
                                        bgcolor: "#F1F5F9",
                                    },
                                    "&:hover .delete-conversation-button": {
                                        opacity: 1,
                                    },
                                }}
                            >
                                <Box
                                    onClick={() =>
                                        handleSelectConversation(
                                            conversation.id
                                        )
                                    }
                                    sx={{
                                        flex: 1,
                                        minWidth: 0,
                                        p: 1.5,
                                        cursor: "pointer",
                                    }}
                                >
                                    <Typography
                                        variant="body2"
                                        sx={{
                                            fontWeight: 600,
                                            color:
                                                activeConversationId === conversation.id
                                                    ? "primary.main"
                                                    : "text.primary",
                                        }}
                                        noWrap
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
                                        ).toLocaleDateString()}
                                    </Typography>
                                </Box>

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
                                    <EditOutlinedIcon fontSize="small" />
                                </IconButton>

                                <IconButton
                                    className="delete-conversation-button"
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
                                        mr: 0.75,
                                        color: "text.secondary",
                                        opacity: 0.65,
                                        transition: "all 0.2s ease",
                                        "&:hover": {
                                            color: "error.main",
                                            bgcolor: "#FEE2E2",
                                        },
                                    }}
                                >
                                    <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                            </Stack>
                        ))}

                        {conversations.length === 0 && (
                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{
                                    px: 1,
                                    py: 2,
                                }}
                            >
                                No conversations yet.
                            </Typography>
                        )}
                    </>
                )}
            </Box>

            <Divider />

            {/* User profile */}


            <Box sx={{ mt: "auto", pt: 1 }}>
                <Box
                    onClick={handleProfileMenuOpen}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setProfileMenuAnchor(event.currentTarget);
                        }
                    }}
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        p: 1.2,
                        borderRadius: 2,
                        cursor: "pointer",
                        transition: "background-color 0.2s",
                        "&:hover": {
                            bgcolor: "action.hover",
                        },
                    }}
                >
                    <Avatar
                        sx={{
                            width: 36,
                            height: 36,
                            bgcolor: "primary.main",
                            fontWeight: 600,
                            fontSize: 15,
                        }}
                    >
                        {user?.name?.charAt(0)?.toUpperCase() || "U"}
                    </Avatar>

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                            variant="body2"
                            sx={{ fontWeight: 600 }}
                            noWrap
                        >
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

                    <ExpandLessIcon
                        sx={{
                            color: "text.secondary",
                            fontSize: 20,
                            transform: profileMenuOpen
                                ? "rotate(180deg)"
                                : "none",
                            transition: "transform 0.2s",
                        }}
                    />
                </Box>

                <Menu
                    anchorEl={profileMenuAnchor}
                    open={profileMenuOpen}
                    onClose={handleProfileMenuClose}
                    anchorOrigin={{
                        vertical: "top",
                        horizontal: "left",
                    }}
                    transformOrigin={{
                        vertical: "bottom",
                        horizontal: "left",
                    }}
                    slotProps={{
                        paper: {
                            sx: {
                                width: 250,
                                mb: 1,
                                borderRadius: 2.5,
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

                        <ListItemText>
                            Personalization Settings
                        </ListItemText>
                    </MenuItem>

                    <Divider />

                    <MenuItem
                        onClick={() => {
                            handleProfileMenuClose();
                            handleLogout();
                        }}
                        sx={{
                            py: 1.2,
                            color: "error.main",
                        }}
                    >
                        <ListItemIcon>
                            <LogoutOutlinedIcon
                                fontSize="small"
                                color="error"
                            />
                        </ListItemIcon>

                        <ListItemText>
                            Log out
                        </ListItemText>
                    </MenuItem>
                </Menu>
            </Box>

        </Box>
    );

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
            {/* ------------------------------------------ */}
            {/* Desktop permanent sidebar */}
            {/* ------------------------------------------ */}

            {!isMobile && (
                <Box
                    sx={{
                        width: 280,
                        flexShrink: 0,
                        borderRight: "1px solid #E2E8F0",
                    }}
                >
                    {sidebarContent}
                </Box>
            )}

            {/* ------------------------------------------ */}
            {/* Mobile temporary sidebar */}
            {/* ------------------------------------------ */}

            <Drawer
                anchor="left"
                open={isMobile && mobileSidebarOpen}
                onClose={() => setMobileSidebarOpen(false)}
                ModalProps={{
                    keepMounted: true,
                }}
                slotProps={{
                    paper: {
                        sx: {
                            width: 280,
                            border: "none",
                        },
                    },
                }}
            >
                {sidebarContent}
            </Drawer>

            {/* ------------------------------------------ */}
            {/* Main chat area */}
            {/* ------------------------------------------ */}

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

                <Stack
                    sx={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 2,
                        px: { xs: 1.5, sm: 3 },
                        py: 2,
                        bgcolor: "#FFFFFF",
                        borderBottom: "1px solid #E2E8F0",
                        flexShrink: 0,
                    }}
                >
                    {isMobile && (
                        <IconButton
                            onClick={() =>
                                setMobileSidebarOpen(true)
                            }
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
                        <Typography sx={{ fontWeight: 700 }}>
                            AI Assistant
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Ask questions about your uploaded documents
                        </Typography>
                    </Box>
                </Stack>

                {/* Error message */}

                {error && (
                    <Alert
                        severity="error"
                        sx={{ m: 2, flexShrink: 0 }}
                        onClose={() => setError("")}
                    >
                        {error}
                    </Alert>
                )}

                {/* -------------------------------------- */}
                {/* Messages area */}
                {/* -------------------------------------- */}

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
                    <Box
                        sx={{
                            maxWidth: 850,
                            mx: "auto",
                        }}
                    >
                        {loading ? (
                            <Stack
                                sx={{
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: 2,
                                    py: 8,
                                }}
                            >
                                <CircularProgress />

                                <Typography
                                    color="text.secondary"
                                    variant="body2"
                                >
                                    Loading your chat...
                                </Typography>
                            </Stack>
                        ) : !activeConversationId ? (
                            /* New conversation welcome screen */

                            <Box
                                sx={{
                                    textAlign: "center",
                                    py: { xs: 8, sm: 12 },
                                    px: 2,
                                }}
                            >
                                <Box
                                    sx={{
                                        width: 72,
                                        height: 72,
                                        borderRadius: "24px",
                                        bgcolor: "#EEF2FF",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        mx: "auto",
                                        mb: 3,
                                    }}
                                >
                                    <AutoAwesomeIcon
                                        sx={{
                                            fontSize: 38,
                                            color: "primary.main",
                                        }}
                                    />
                                </Box>

                                <Typography
                                    variant="h4"
                                    sx={{
                                        fontWeight: 800,
                                        letterSpacing: "-0.5px",
                                        fontSize: {
                                            xs: "1.75rem",
                                            sm: "2.125rem",
                                        },
                                    }}
                                >
                                    What can I help you with?
                                </Typography>

                                <Typography
                                    color="text.secondary"
                                    sx={{
                                        mt: 1.5,
                                        maxWidth: 480,
                                        mx: "auto",
                                        lineHeight: 1.8,
                                    }}
                                >
                                    Ask questions about your uploaded
                                    documents. I'll find relevant
                                    information from your personal
                                    knowledge base and provide answers
                                    with sources.
                                </Typography>
                            </Box>
                        ) : messagesLoading ? (
                            /* Loading conversation messages */

                            <Stack
                                sx={{
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: 2,
                                    py: 8,
                                }}
                            >
                                <CircularProgress />

                                <Typography
                                    color="text.secondary"
                                    variant="body2"
                                >
                                    Loading conversation history...
                                </Typography>
                            </Stack>
                        ) : messages.length === 0 ? (
                            /* Empty existing conversation */

                            <Box
                                sx={{
                                    textAlign: "center",
                                    py: 12,
                                    px: 2,
                                }}
                            >
                                <AutoAwesomeIcon
                                    sx={{
                                        fontSize: 50,
                                        color: "primary.main",
                                        mb: 2,
                                    }}
                                />

                                <Typography
                                    variant="h5"
                                    sx={{ fontWeight: 700 }}
                                >
                                    What would you like to know?
                                </Typography>

                                <Typography
                                    color="text.secondary"
                                    sx={{ mt: 1 }}
                                >
                                    Ask a question about your personal
                                    knowledge base.
                                </Typography>
                            </Box>
                        ) : (
                            /* Conversation messages */

                            <Stack sx={{ gap: 3 }}>
                                {messages.map((message) => (
                                    <Stack
                                        key={message.id}
                                        sx={{
                                            flexDirection: "row",
                                            justifyContent:
                                                message.role === "USER"
                                                    ? "flex-end"
                                                    : "flex-start",
                                            alignItems: "flex-start",
                                            gap: 2,
                                        }}
                                    >
                                        {message.role === "ASSISTANT" && (
                                            <Avatar
                                                sx={{
                                                    bgcolor: "primary.main",
                                                    width: 34,
                                                    height: 34,
                                                }}
                                            >
                                                <AutoAwesomeIcon fontSize="small" />
                                            </Avatar>
                                        )}

                                        <Box
                                            sx={{
                                                minWidth: 0,
                                                maxWidth: {
                                                    xs: "90%",
                                                    sm: "75%",
                                                },
                                                display: "flex",
                                                flexDirection: "column",
                                                alignItems:
                                                    message.role === "USER"
                                                        ? "flex-end"
                                                        : "flex-start",
                                            }}
                                        >
                                            <Typography
                                                variant="body2"
                                                sx={{
                                                    fontWeight: 700,
                                                    mb: 1,
                                                }}
                                            >
                                                {message.role === "USER"
                                                    ? "You"
                                                    : "AI Assistant"}
                                            </Typography>

                                            <Paper
                                                variant="outlined"
                                                sx={{
                                                    p: 2,
                                                    borderRadius: 2,
                                                    bgcolor:
                                                        message.role === "USER"
                                                            ? "#F1F5F9"
                                                            : "#FFFFFF",
                                                    overflowWrap: "anywhere",

                                                    "& p:first-of-type": {
                                                        mt: 0,
                                                    },

                                                    "& p:last-child": {
                                                        mb: 0,
                                                    },

                                                    "& pre": {
                                                        overflowX: "auto",
                                                        p: 2,
                                                        borderRadius: 1,
                                                        bgcolor: "#F1F5F9",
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

                                                    "& img": {
                                                        maxWidth: "100%",
                                                    },
                                                }}
                                            >
                                                <ReactMarkdown
                                                    remarkPlugins={[remarkGfm, remarkMath]}
                                                    rehypePlugins={[rehypeKatex]}
                                                >
                                                    {message.content}
                                                </ReactMarkdown>
                                            </Paper>

                                            {/* Citations */}

                                            {message.citations &&
                                                message.citations.length > 0 && (
                                                    <Box sx={{ mt: 1.5 }}>
                                                        <Stack
                                                            sx={{
                                                                flexDirection: "row",
                                                                alignItems: "center",
                                                                gap: 1,
                                                            }}
                                                        >
                                                            <MenuBookOutlinedIcon
                                                                fontSize="small"
                                                                color="action"
                                                            />

                                                            <Typography
                                                                variant="caption"
                                                                sx={{ fontWeight: 700 }}
                                                            >
                                                                SOURCES
                                                            </Typography>
                                                        </Stack>

                                                        <Stack
                                                            sx={{
                                                                flexDirection: "row",
                                                                flexWrap: "wrap",
                                                                columnGap: 1,
                                                                rowGap: 1,
                                                                mt: 1,
                                                            }}
                                                        >
                                                            {message.citations.map(
                                                                (citation, index) => (
                                                                    <Paper
                                                                        key={`${citation.documentId}-${citation.pageNumber}-${index}`}
                                                                        variant="outlined"
                                                                        sx={{
                                                                            px: 1.5,
                                                                            py: 0.75,
                                                                        }}
                                                                    >
                                                                        <Typography variant="caption">
                                                                            {citation.filename}

                                                                            {citation.pageNumber != null
                                                                                ? ` · Page ${citation.pageNumber}`
                                                                                : ""}
                                                                        </Typography>
                                                                    </Paper>
                                                                )
                                                            )}
                                                        </Stack>
                                                    </Box>
                                                )}
                                        </Box>

                                        {message.role === "USER" && (
                                            <Avatar
                                                sx={{
                                                    bgcolor: "#0F766E",
                                                    width: 34,
                                                    height: 34,
                                                }}
                                            >
                                                {user?.name
                                                    ?.charAt(0)
                                                    ?.toUpperCase() || "U"}
                                            </Avatar>
                                        )}
                                    </Stack>
                                ))}

                                {/* AI typing indicator */}

                                {sending && <TypingIndicator />}
                            </Stack>
                        )}

                        <div ref={bottomRef} />
                    </Box>
                </Box>

                {/* -------------------------------------- */}
                {/* Message composer */}
                {/* -------------------------------------- */}

                <Box
                    sx={{
                        px: { xs: 1.5, sm: 3 },
                        pb: 1.5,
                        pt: 1,
                        bgcolor: "#F8FAFC",
                        flexShrink: 0,
                    }}
                >
                    <Box
                        component="form"
                        onSubmit={sendMessage}
                        sx={{
                            maxWidth: 850,
                            mx: "auto",
                        }}
                    >
                        <Stack
                            sx={{
                                flexDirection: "row",
                                alignItems: "flex-end",
                                gap: 1.5,
                            }}
                        >
                            <TextField
                                fullWidth
                                multiline
                                maxRows={5}
                                sx={{
                                    "& .MuiOutlinedInput-root": {
                                        borderRadius: "25px",
                                        bgcolor: "#FFFFFF",
                                    },
                                }}
                                placeholder={
                                    activeConversationId
                                        ? "Ask a follow-up question..."
                                        : "Ask anything about your documents..."
                                }
                                value={input}
                                onChange={(event) =>
                                    setInput(event.target.value)
                                }
                                disabled={sending || creating || loading}
                                onKeyDown={(event) => {
                                    if (
                                        event.key === "Enter" &&
                                        !event.shiftKey &&
                                        !event.nativeEvent.isComposing
                                    ) {
                                        event.preventDefault();

                                        const form =
                                            event.currentTarget.closest("form");

                                        form?.requestSubmit();
                                    }
                                }}
                            />

                            <IconButton
                                type="submit"
                                color="primary"
                                disabled={
                                    !input.trim() ||
                                    sending ||
                                    creating ||
                                    loading
                                }
                                sx={{
                                    bgcolor: "primary.main",
                                    color: "#FFFFFF",
                                    width: 48,
                                    height: 48,
                                    flexShrink: 0,
                                    "&:hover": {
                                        bgcolor: "primary.dark",
                                    },
                                    "&.Mui-disabled": {
                                        bgcolor: "#E2E8F0",
                                        color: "#94A3B8",
                                    },
                                }}
                            >
                                <SendIcon />
                            </IconButton>
                        </Stack>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{
                                display: "block",
                                textAlign: "center",
                                mt: 1,
                            }}
                        >
                            AI responses may be inaccurate. Verify
                            important information against the cited
                            documents.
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