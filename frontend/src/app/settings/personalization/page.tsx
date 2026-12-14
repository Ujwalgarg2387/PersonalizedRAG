"use client";

import { useCallback, useEffect, useState } from "react";

import {
    Alert,
    Box,
    Button,
    ButtonBase,
    CircularProgress,
    MenuItem,
    Paper,
    TextField,
    Typography,
} from "@mui/material";

import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import TuneIcon from "@mui/icons-material/Tune";
import BoltOutlinedIcon from "@mui/icons-material/BoltOutlined";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import CodeIcon from "@mui/icons-material/Code";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";

import api from "@/lib/api";
import SettingsHeader from "@/components/settings/SettingsHeader";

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

const responseStyles = [
    {
        value: "CONCISE",
        label: "Concise",
        description: "Short and direct answers",
        icon: <BoltOutlinedIcon />,
    },
    {
        value: "DETAILED",
        label: "Detailed",
        description: "Explanations with useful context",
        icon: <ArticleOutlinedIcon />,
    },
    {
        value: "TECHNICAL",
        label: "Technical",
        description: "In-depth technical explanations",
        icon: <CodeIcon />,
    },
    {
        value: "SIMPLE",
        label: "Simple",
        description: "Beginner-friendly explanations",
        icon: <SchoolOutlinedIcon />,
    },
];

const cardSx = {
    p: { xs: 2, sm: 3 },
    mb: 3,
    borderRadius: "16px",
    boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
};

// --------------------------------------------------
// Default preferences
// --------------------------------------------------

const defaultPreferences: UserPreference = {
    preferredLanguage: "English",
    responseStyle: "DETAILED",
    customInstructions: "",
};

// --------------------------------------------------
// Personalization page
// --------------------------------------------------

export default function PersonalizationPage() {
    const [preferences, setPreferences] =
        useState<UserPreference>(defaultPreferences);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // --------------------------------------------------
    // Load preferences
    // --------------------------------------------------

    const loadPreferences = useCallback(async () => {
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
    }, []);

    useEffect(() => {
        loadPreferences();
    }, [loadPreferences]);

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
            <Box sx={{ display: "grid", placeItems: "center", py: 12 }}>
                <CircularProgress />
            </Box>
        );
    }

    // --------------------------------------------------
    // Main UI
    // --------------------------------------------------

    return (
        <>
            <SettingsHeader
                icon={<TuneIcon />}
                title="Personalization"
                description="Customize how your AI assistant communicates and responds to your questions."
            />

            {error && (
                <Alert severity="error" sx={{ mb: 3 }}>
                    {error}
                </Alert>
            )}

            {success && (
                <Alert severity="success" sx={{ mb: 3 }}>
                    {success}
                </Alert>
            )}

            {/* Response style */}
            <Paper variant="outlined" sx={cardSx}>
                <Typography variant="h6">Response style</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Controls the tone and level of detail in AI responses.
                </Typography>

                <Box
                    sx={{
                        display: "grid",
                        gap: 1.5,
                        gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                    }}
                >
                    {responseStyles.map((style) => {
                        const selected =
                            preferences.responseStyle === style.value;

                        return (
                            <ButtonBase
                                key={style.value}
                                aria-pressed={selected}
                                onClick={() =>
                                    handleChange("responseStyle", style.value)
                                }
                                sx={{
                                    display: "flex",
                                    justifyContent: "flex-start",
                                    textAlign: "left",
                                    gap: 1.5,
                                    p: 2,
                                    border: "2px solid",
                                    borderRadius: "12px",
                                    borderColor: selected
                                        ? "primary.main"
                                        : "divider",
                                    bgcolor: selected
                                        ? "primary.light"
                                        : "#fff",
                                    "&:hover": { borderColor: "primary.main" },
                                    "&.Mui-focusVisible": {
                                        outline: "3px solid #A5B4FC",
                                    },
                                }}
                            >
                                <Box
                                    sx={{
                                        display: "flex",
                                        color: selected
                                            ? "primary.main"
                                            : "text.secondary",
                                    }}
                                >
                                    {style.icon}
                                </Box>
                                <Box sx={{ flex: 1 }}>
                                    <Typography sx={{ fontWeight: 600 }}>
                                        {style.label}
                                    </Typography>
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {style.description}
                                    </Typography>
                                </Box>
                                {selected && (
                                    <CheckCircleIcon
                                        color="primary"
                                        fontSize="small"
                                    />
                                )}
                            </ButtonBase>
                        );
                    })}
                </Box>
            </Paper>

            {/* Language and instructions */}
            <Paper variant="outlined" sx={cardSx}>
                <Typography variant="h6">Language and instructions</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Tell the assistant how you want it to respond. These
                    instructions will be used as additional context.
                </Typography>

                <TextField
                    select
                    fullWidth
                    label="Preferred language"
                    value={preferences.preferredLanguage}
                    onChange={(event) =>
                        handleChange("preferredLanguage", event.target.value)
                    }
                    helperText="The language in which you prefer to receive answers."
                    sx={{ mb: 3 }}
                >
                    {[
                        "English",
                        "Hindi",
                        "Hinglish",
                        "Spanish",
                        "French",
                        "German",
                    ].map((language) => (
                        <MenuItem key={language} value={language}>
                            {language}
                        </MenuItem>
                    ))}
                </TextField>

                <TextField
                    fullWidth
                    multiline
                    minRows={5}
                    maxRows={10}
                    label="Your instructions"
                    placeholder="For example: Explain concepts step by step. Prefer practical examples and code snippets. Avoid unnecessarily long introductions."
                    value={preferences.customInstructions}
                    onChange={(event) =>
                        handleChange("customInstructions", event.target.value)
                    }
                    slotProps={{ htmlInput: { maxLength: 5000 } }}
                    helperText={`${preferences.customInstructions.length}/5000 characters`}
                />

                <Box
                    sx={{
                        mt: 3,
                        display: "flex",
                        flexDirection: { xs: "column", sm: "row" },
                        justifyContent: "flex-end",
                        gap: 1.5,
                    }}
                >
                    <Button
                        variant="outlined"
                        color="inherit"
                        onClick={() => void loadPreferences()}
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
                                <CircularProgress size={18} color="inherit" />
                            ) : (
                                <SaveOutlinedIcon />
                            )
                        }
                    >
                        {saving ? "Saving..." : "Save preferences"}
                    </Button>
                </Box>
            </Paper>
        </>
    );
}