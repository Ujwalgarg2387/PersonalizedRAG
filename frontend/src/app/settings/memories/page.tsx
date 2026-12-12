"use client";


import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material/Select";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

import { memoryApi } from "@/lib/memoryApi";
import type {
  UserMemory as Memory,
  MemoryCategory,
  CreateMemoryRequest,
} from "@/app/types/memory";

const categories: MemoryCategory[] = [
  "PROFILE",
  "PREFERENCE",
  "PROJECT",
  "GOAL",
  "OTHER",
];

const emptyForm: CreateMemoryRequest = {
  content: "",
  category: "OTHER",
  importance: 3,
};

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return date.toLocaleString();
}

function formatCategory(category: MemoryCategory): string {
  return category.charAt(0) + category.slice(1).toLowerCase();
}

export default function MemoriesPage() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingMemory, setEditingMemory] = useState<Memory | null>(null);
  const [form, setForm] = useState<CreateMemoryRequest>(emptyForm);

  const [filter, setFilter] = useState<
    "ALL" | "ACTIVE" | "INACTIVE"
  >("ALL");

  const loadMemories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await memoryApi.getAll();
      setMemories(data);
    } catch (err) {
      console.error("Failed to load memories:", err);
      setError("Unable to load your memories. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMemories();
  }, [loadMemories]);

  const filteredMemories = useMemo(() => {
    if (filter === "ACTIVE") {
      return memories.filter((memory) => memory.active);
    }

    if (filter === "INACTIVE") {
      return memories.filter((memory) => !memory.active);
    }

    return memories;
  }, [memories, filter]);

  const activeCount = useMemo(
    () => memories.filter((memory) => memory.active).length,
    [memories]
  );

  const openCreateDialog = () => {
    setEditingMemory(null);
    setForm(emptyForm);
    setError("");
    setDialogOpen(true);
  };

  const openEditDialog = (memory: Memory) => {
    setEditingMemory(memory);
    setForm({
      content: memory.content,
      category: memory.category,
      importance: memory.importance,
    });
    setError("");
    setDialogOpen(true);
  };

  const closeDialog = () => {
    if (saving) return;

    setDialogOpen(false);
    setEditingMemory(null);
    setForm(emptyForm);
  };

  const handleCategoryChange = (
    event: SelectChangeEvent<MemoryCategory>
  ) => {
    setForm((previous) => ({
      ...previous,
      category: event.target.value as MemoryCategory,
    }));
  };

  const handleSave = async () => {
    const content = form.content.trim();

    if (!content) {
      setError("Memory content cannot be empty.");
      return;
    }

    if (content.length > 5000) {
      setError("Memory content cannot exceed 5000 characters.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload: CreateMemoryRequest = {
        content,
        category: form.category,
        importance: form.importance,
      };

      if (editingMemory) {
        await memoryApi.update(editingMemory.id, payload);
        setSuccess("Memory updated successfully.");
      } else {
        await memoryApi.create(payload);
        setSuccess("Memory created successfully.");
      }

      setDialogOpen(false);
      setEditingMemory(null);
      setForm(emptyForm);

      await loadMemories();
    } catch (err) {
      console.error("Failed to save memory:", err);
      setError("Unable to save this memory. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (memory: Memory) => {
    try {
      setError("");
      setSuccess("");

      await memoryApi.updateStatus(memory.id, {
        active: !memory.active,
      });

      setMemories((previous) =>
        previous.map((item) =>
          item.id === memory.id
            ? { ...item, active: !item.active }
            : item
        )
      );

      setSuccess(
        memory.active
          ? "Memory deactivated."
          : "Memory activated."
      );
    } catch (err) {
      console.error("Failed to update memory status:", err);
      setError("Unable to update memory status.");
    }
  };

  const handleDelete = async (memory: Memory) => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this memory?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await memoryApi.delete(memory.id);

      setMemories((previous) =>
        previous.filter((item) => item.id !== memory.id)
      );

      setSuccess("Memory deleted successfully.");
    } catch (err) {
      console.error("Failed to delete memory:", err);
      setError("Unable to delete this memory.");
    }
  };

  return (
    <Box
      sx={{
        maxWidth: 1000,
        mx: "auto",
        px: { xs: 2, sm: 3 },
        py: { xs: 3, sm: 5 },
      }}
    >
      <Stack spacing={3}>
        <Stack
          sx={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          <Box>
            <Button
              component={Link}
              href="/settings"
              startIcon={<ArrowBackIcon />}
              sx={{ mb: 1, px: 0 }}
            >
              Back to Settings
            </Button>

            <Typography
              variant="h4"
              sx={{ fontWeight: 700 }}
            >
              Manage Memories
            </Typography>

            <Typography
              variant="body2"
              sx={{
                mt: 0.75,
                color: "text.secondary",
              }}
            >
              Review and manage the information your assistant remembers to
              personalize its responses.
            </Typography>
          </Box>

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openCreateDialog}
          >
            Add Memory
          </Button>
        </Stack>

        {error && !dialogOpen && (
          <Alert severity="error" onClose={() => setError("")}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" onClose={() => setSuccess("")}>
            {success}
          </Alert>
        )}

        <Card variant="outlined">
          <CardContent>
            <Stack
              sx={{
                flexDirection: { xs: "column", sm: "row" },
                alignItems: { xs: "flex-start", sm: "center" },
                justifyContent: "space-between",
                gap: 2,
              }}
            >
              <Box>
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 600 }}
                >
                  Your memories
                </Typography>

                <Typography
                  variant="body2"
                  sx={{ color: "text.secondary" }}
                >
                  {activeCount} active out of {memories.length} total memories
                </Typography>
              </Box>

              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel id="memory-filter-label">
                  Show
                </InputLabel>
                <Select
                  labelId="memory-filter-label"
                  value={filter}
                  label="Show"
                  onChange={(event) =>
                    setFilter(
                      event.target.value as
                      | "ALL"
                      | "ACTIVE"
                      | "INACTIVE"
                    )
                  }
                >
                  <MenuItem value="ALL">All memories</MenuItem>
                  <MenuItem value="ACTIVE">Active</MenuItem>
                  <MenuItem value="INACTIVE">Inactive</MenuItem>
                </Select>
              </FormControl>
            </Stack>
          </CardContent>
        </Card>

        {loading ? (
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              py: 8,
            }}
          >
            <CircularProgress />
          </Box>
        ) : filteredMemories.length === 0 ? (
          <Card variant="outlined">
            <CardContent>
              <Stack
                sx={{ py: 5, textAlign: "center", gap: 1.5, alignItems: "center" }}
              >
                <Typography sx={{ variant: "h6", fontWeight: 600 }}>
                  No memories found
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ maxWidth: 420 }}
                >
                  {filter === "ALL"
                    ? "Your assistant has not saved any memories yet. You can add one manually."
                    : "There are no $DIL10 memories."}
                </Typography>

                {filter === "ALL" && (
                  <Button
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={openCreateDialog}
                    sx={{ mt: 1 }}
                  >
                    Add your first memory
                  </Button>
                )}
              </Stack>
            </CardContent>
          </Card>
        ) : (
          <Stack spacing={2}>
            {filteredMemories.map((memory) => (
              <Card
                key={memory.id}
                variant="outlined"
                sx={{
                  opacity: memory.active ? 1 : 0.7,
                }}
              >
                <CardContent>
                  <Stack spacing={2}>
                    <Stack
                      sx={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: 2,
                      }}
                    >
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          variant="body1"
                          sx={{
                            whiteSpace: "pre-wrap",
                            overflowWrap: "anywhere",
                            lineHeight: 1.7,
                          }}
                        >
                          {memory.content}
                        </Typography>
                      </Box>

                      <Stack
                        sx={{
                          flexDirection: "row",
                          gap: 0.5,
                        }}
                      >
                        <Tooltip title="Edit memory">
                          <IconButton
                            size="small"
                            onClick={() => openEditDialog(memory)}
                            aria-label="Edit memory"
                          >
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>

                        <Tooltip title="Delete memory">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleDelete(memory)}
                            aria-label="Delete memory"
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </Stack>

                    <Divider />

                    <Stack
                      sx={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 2,
                      }}
                    >
                      <Stack
                        sx={{
                          flexDirection: "row",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: 1,
                        }}
                      >
                        <Chip
                          size="small"
                          label={formatCategory(memory.category)}
                          variant="outlined"
                        />

                        <Chip
                          size="small"
                          label={`Importance: ${memory.importance}/5`}
                        variant="outlined"
/>

                        <Chip
                          size="small"
                          label={
                            memory.sourceType === "MANUAL"
                              ? "Manually added"
                              : "From conversation"
                          }
                          color={
                            memory.sourceType === "MANUAL"
                              ? "default"
                              : "info"
                          }
                          variant="outlined"
                        />

                        <Chip
                          size="small"
                          label={memory.active ? "Active" : "Inactive"}
                          color={memory.active ? "success" : "default"}
                        />
                      </Stack>

                      <Stack
                        sx={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 1,
                        }}
                      >
                        <Typography
                          variant="caption"
                          sx={{ color: "text.secondary" }}
                        >
                          {formatDate(memory.updatedAt)}
                        </Typography>

                        <Tooltip
                          title={
                            memory.active
                              ? "Deactivate memory"
                              : "Activate memory"
                          }
                        >
                          <Switch
                            checked={memory.active}
                            onChange={() =>
                              void handleToggleStatus(memory)
                            }
                            size="small"
                            slotProps={{
                              input: {
                                "aria-label": memory.active
                                  ? "Deactivate memory"
                                  : "Activate memory",
                              },
                            }}
                          />
                        </Tooltip>
                      </Stack>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
        )}
      </Stack>

      <Dialog
        open={dialogOpen}
        onClose={closeDialog}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          {editingMemory ? "Edit Memory" : "Add Memory"}
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            {error && (
              <Alert severity="error" onClose={() => setError("")}>
                {error}
              </Alert>
            )}

            <TextField
              label="Memory content"
              placeholder="For example: I prefer Java Spring Boot for backend development."
              multiline
              minRows={4}
              maxRows={10}
              fullWidth
              value={form.content}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  content: event.target.value,
                }))
              }
              slotProps={{
                htmlInput: {
                  maxLength: 5000,
                },
              }}
              helperText={`${form.content.length}/5000 characters`}
/>

            <FormControl fullWidth>
              <InputLabel id="memory-category-label">
                Category
              </InputLabel>
              <Select
                labelId="memory-category-label"
                value={form.category}
                label="Category"
                onChange={handleCategoryChange}
              >
                {categories.map((category) => (
                  <MenuItem key={category} value={category}>
                    {formatCategory(category)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Box>
              <Typography
                variant="body2"
                
                sx={{ mb: 1, fontWeight:600 }}
              >
                Importance
              </Typography>

              <FormControl fullWidth>
                <Select
                  value={form.importance}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      importance: Number(event.target.value),
                    }))
                  }
                >
                  {[1, 2, 3, 4, 5].map((value) => (
                    <MenuItem key={value} value={value}>
                      {value} {value === 1 ? "(Low)" : value === 5 ? "(High)" : ""}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeDialog} disabled={saving}>
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={() => void handleSave()}
            disabled={saving || !form.content.trim()}
          >
            {saving ? (
              <CircularProgress size={20} color="inherit" />
            ) : editingMemory ? (
              "Save Changes"
            ) : (
              "Create Memory"
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}