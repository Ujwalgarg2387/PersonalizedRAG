"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    CircularProgress,
    CardActionArea,
    Divider,
    MenuItem,
    Stack,
    TextField,
    Typography,
} from "@mui/material";

import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import MemoryIcon from "@mui/icons-material/Memory";
import ArrowForwardIosIcon from "@mui/icons-material/ArrowForwardIos";

import api from "@/lib/api";

// --------------------------------------------------
// Types
// --------------------------------------------------

type ResponseStyle =
    | "CONCISE"
    | "DETAILED"
    | "TECHNICAL"
    | "SIMPLE";

interface UserPreference {
    id?: string;
    preferredLanguage: string;
    responseStyle: ResponseStyle;
    customInstructions: string;
    createdAt?: string;
    updatedAt?: string;
}

// --------------------------------------------------
// Default preferences
// --------------------------------------------------

const defaultPreferences: UserPreference = {
    preferredLanguage: "English",
    responseStyle: "DETAILED",
    customInstructions: "",
};

// --------------------------------------------------
// Settings page
// --------------------------------------------------

export default function SettingsPage() {
    const [preferences, setPreferences] =
        useState<UserPreference>(defaultPreferences);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // --------------------------------------------------
    // Load preferences
    // --------------------------------------------------

    const loadPreferences = async () => {
        try {
            setLoading(true);
            setError("");
            setSuccess("");

            const response = await api.get<UserPreference>(
                "/users/preferences"
            );

            setPreferences({
                ...defaultPreferences,
                ...response.data,
            });
        } catch (err: unknown) {
            const error = err as {
                response?: {
                    status?: number;
                    data?: {
                        message?: string;
                    };
                };
            };

            // A 404 means the user has not saved preferences yet.
            if (error.response?.status === 404) {
                setPreferences({ ...defaultPreferences });
            } else {
                setError(
                    error.response?.data?.message ||
                        "Unable to load your preferences."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPreferences();
    }, []);

    // --------------------------------------------------
    // Handle field changes
    // --------------------------------------------------

    const handleChange = (
        field: keyof UserPreference,
        value: string
    ) => {
        setPreferences((previous) => ({
            ...previous,
            [field]: value,
        }));

        setSuccess("");
        setError("");
    };

    // --------------------------------------------------
    // Save preferences
    // --------------------------------------------------

    const handleSave = async () => {
        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const payload = {
                preferredLanguage: preferences.preferredLanguage,
                responseStyle: preferences.responseStyle,
                customInstructions: preferences.customInstructions,
            };

            const response = await api.put<UserPreference>(
                "/users/preferences",
                payload
            );

            setPreferences({
                ...defaultPreferences,
                ...response.data,
            });

            setSuccess(
                "Your preferences have been saved successfully."
            );
        } catch (err: unknown) {
            const error = err as {
                response?: {
                    data?: {
                        message?: string;
                    };
                };
            };

            setError(
                error.response?.data?.message ||
                    "Unable to save your preferences. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    // --------------------------------------------------
    // Loading state
    // --------------------------------------------------

    if (loading) {
        return (
            <Box
                sx={{
                    minHeight: "70vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                }}
            >
                <CircularProgress />
            </Box>
        );
    }

    // --------------------------------------------------
    // Main UI
    // --------------------------------------------------

    return (
        <Box
            sx={{
                maxWidth: 900,
                mx: "auto",
                px: { xs: 2, sm: 3 },
                py: { xs: 3, md: 5 },
            }}
        >
            {/* Page heading */}

            <Stack
                sx={{
                    gap: 1,
                    mb: 4,
                }}
            >
                <Stack
                    sx={{
                        flexDirection: "row",
                        gap: 1.5,
                        alignItems: "center",
                    }}
                >
                    <SettingsOutlinedIcon
                        sx={{
                            fontSize: 30,
                            color: "primary.main",
                        }}
                    />

                    <Typography
                        variant="h4"
                        sx={{
                            fontWeight: 700,
                        }}
                    >
                        Personalization
                    </Typography>
                </Stack>

                <Typography
                    color="text.secondary"
                >
                    Customize how your AI assistant communicates and
                    responds to your questions.
                </Typography>
            </Stack>

            {/* Error message */}

            {error && (
                <Alert
                    severity="error"
                    sx={{ mb: 3 }}
                >
                    {error}
                </Alert>
            )}

            {/* Success message */}

            {success && (
                <Alert
                    severity="success"
                    sx={{ mb: 3 }}
                >
                    {success}
                </Alert>
            )}

            {/* Preferences card */}

            <Card variant="outlined">
                <CardContent
                    sx={{
                        p: {
                            xs: 2,
                            sm: 3,
                        },
                    }}
                >
                    <Stack
                        sx={{
                            gap: 3,
                        }}
                    >
                        {/* Response preferences heading */}

                        <Box>
                            <Typography
                                variant="h6"
                                sx={{
                                    fontWeight: 600,
                                }}
                            >
                                Response preferences
                            </Typography>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                            >
                                Choose your preferred language and
                                response style.
                            </Typography>
                        </Box>

                        <Divider />

                        {/* Preferred language */}

                        <TextField
                            select
                            fullWidth
                            label="Preferred language"
                            value={preferences.preferredLanguage}
                            onChange={(event) =>
                                handleChange(
                                    "preferredLanguage",
                                    event.target.value
                                )
                            }
                            helperText="The language in which you prefer to receive answers."
                        >
                            {[
                                "English",
                                "Hindi",
                                "Hinglish",
                                "Spanish",
                                "French",
                                "German",
                            ].map((language) => (
                                <MenuItem
                                    key={language}
                                    value={language}
                                >
                                    {language}
                                </MenuItem>
                            ))}
                        </TextField>

                        {/* Response style */}

                        <TextField
                            select
                            fullWidth
                            label="Response style"
                            value={preferences.responseStyle}
                            onChange={(event) =>
                                handleChange(
                                    "responseStyle",
                                    event.target.value
                                )
                            }
                            helperText="Controls the tone and level of detail in AI responses."
                        >
                            <MenuItem value="CONCISE">
                                Concise — Short and direct answers
                            </MenuItem>

                            <MenuItem value="DETAILED">
                                Detailed — Explanations with useful context
                            </MenuItem>

                            <MenuItem value="TECHNICAL">
                                Technical — In-depth technical explanations
                            </MenuItem>

                            <MenuItem value="SIMPLE">
                                Simple — Beginner-friendly explanations
                            </MenuItem>
                        </TextField>

                        <Divider />

                        {/* Custom instructions heading */}

                        <Box>
                            <Typography
                                variant="h6"
                                sx={{
                                    fontWeight: 600,
                                }}
                            >
                                Custom instructions
                            </Typography>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                            >
                                Tell the assistant how you want it to
                                respond. These instructions will be
                                used as additional context.
                            </Typography>
                        </Box>

                        {/* Custom instructions input */}

                        <TextField
                            fullWidth
                            multiline
                            minRows={5}
                            maxRows={10}
                            label="Your instructions"
                            placeholder="For example: Explain concepts step by step. Prefer practical examples and code snippets. Avoid unnecessarily long introductions."
                            value={preferences.customInstructions}
                            onChange={(event) =>
                                handleChange(
                                    "customInstructions",
                                    event.target.value
                                )
                            }
                            slotProps={{
                                htmlInput: {
                                    maxLength: 5000,
                                },
                            }}
                            helperText={`${preferences.customInstructions.length}/5000 characters`}
                        />

                        <Divider />

                        {/* Action buttons */}

                        <Stack
                            sx={{
                                flexDirection: {
                                    xs: "column",
                                    sm: "row",
                                },
                                justifyContent: "flex-end",
                                gap: 2,
                            }}
                        >
                            <Button
                                variant="outlined"
                                color="inherit"
                                onClick={loadPreferences}
                                disabled={saving}
                            >
                                Reset changes
                            </Button>

                            <Button
                                variant="contained"
                                onClick={handleSave}
                                disabled={saving}
                                startIcon={
                                    saving ? (
                                        <CircularProgress
                                            size={18}
                                            color="inherit"
                                        />
                                    ) : (
                                        <SaveOutlinedIcon />
                                    )
                                }
                            >
                                {saving
                                    ? "Saving..."
                                    : "Save preferences"}
                            </Button>
                        </Stack>
                    </Stack>
                </CardContent>
            </Card>

            <Card variant="outlined">
  <CardActionArea
    component={Link}
    href="/settings/memories"
    sx={{ p: 2.5 }}
  >
    <Stack sx ={{ flexDirection: "row", gap: 2, alignItems: "center"}}
    >
      <MemoryIcon color="primary" fontSize="large" />

      <Box sx={{ flex: 1 }}>
        <Typography variant="subtitle1" sx={{fontWeight:600}}>
          Manage Memories
        </Typography>

        <Typography variant="body2" color="text.secondary">
          View, edit, activate, or delete information your assistant
          remembers about you.
        </Typography>
      </Box>

      <ArrowForwardIosIcon
        fontSize="small"
        color="action"
      />
    </Stack>
  </CardActionArea>
</Card>
        </Box>
    );
}