"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Rating,
  Select,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material/Select";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import MemoryIcon from "@mui/icons-material/Memory";

import { memoryApi } from "@/lib/memoryApi";
import SettingsHeader from "@/components/settings/SettingsHeader";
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

const categoryStyles: Record<MemoryCategory, { color: string; bg: string }> = {
  PROFILE: { color: "#4338CA", bg: "#EEF2FF" },
  PREFERENCE: { color: "#0F766E", bg: "#F0FDFA" },
  PROJECT: { color: "#1D4ED8", bg: "#EFF6FF" },
  GOAL: { color: "#B45309", bg: "#FEF3C7" },
  OTHER: { color: "#475569", bg: "#F1F5F9" },
};

const cardSx = {
  borderRadius: "16px",
  boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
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

  const [pendingDelete, setPendingDelete] = useState<Memory | null>(null);
  const [deleting, setDeleting] = useState(false);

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
    try {
      setDeleting(true);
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
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  const stats = [
    { label: "Total", value: memories.length },
    { label: "Active", value: activeCount },
    {
      label: "From conversations",
      value: memories.filter((memory) => memory.sourceType !== "MANUAL").length,
    },
  ];

  return (
    <>
    <SettingsHeader
      icon={<MemoryIcon />}
      title="Manage Memories"
      description="Review what your assistant remembers to personalize its responses."
      action={
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={openCreateDialog}
          sx={{
            flexShrink: 0,
            bgcolor: "#fff",
            color: "primary.dark",
            "&:hover": { bgcolor: "#EEF2FF" },
          }}
        >
          Add Memory
        </Button>
      }
    />

    {error && !dialogOpen && (
      <Alert severity="error" onClose={() => setError("")} sx={{ mb: 2 }}>
        {error}
      </Alert>
    )}

    {success && (
      <Alert severity="success" onClose={() => setSuccess("")} sx={{ mb: 2 }}>
        {success}
      </Alert>
    )}

    {/* STATISTICS */}
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: { xs: 1, sm: 2 },
        mb: 3,
      }}
    >
      {stats.map((stat) => (
        <Paper
          key={stat.label}
          variant="outlined"
          sx={{ ...cardSx, p: { xs: 1.5, sm: 2.5 } }}
        >
          <Typography variant="h5">{loading ? "–" : stat.value}</Typography>
          <Typography variant="body2" color="text.secondary">
            {stat.label}
          </Typography>
        </Paper>
      ))}
    </Box>

    {/* FILTER */}
    <ToggleButtonGroup
      exclusive
      size="small"
      color="primary"
      value={filter}
      onChange={(_, value) => {
        if (value) setFilter(value);
      }}
      aria-label="Filter memories"
      sx={{ mb: 2, bgcolor: "#fff" }}
    >
      <ToggleButton value="ALL" sx={{ px: 2 }}>All</ToggleButton>
      <ToggleButton value="ACTIVE" sx={{ px: 2 }}>Active</ToggleButton>
      <ToggleButton value="INACTIVE" sx={{ px: 2 }}>Inactive</ToggleButton>
    </ToggleButtonGroup>

    {/* LIST */}
    {loading ? (
      <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
        <CircularProgress />
      </Box>
    ) : filteredMemories.length === 0 ? (
      <Paper variant="outlined" sx={{ ...cardSx, py: 6, px: 2, textAlign: "center" }}>
        <MemoryIcon color="disabled" sx={{ fontSize: 40 }} />
        <Typography variant="h6" sx={{ mt: 1 }}>
          No memories found
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {filter === "ALL"
            ? "Your assistant has not saved any memories yet. You can add one manually."
            : `There are no ${filter.toLowerCase()} memories.`}
        </Typography>

        {filter === "ALL" && (
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={openCreateDialog}
            sx={{ mt: 2 }}
          >
            Add your first memory
          </Button>
        )}
      </Paper>
    ) : (
      <Stack sx={{ gap: 2 }}>
        {filteredMemories.map((memory) => {
          const style = categoryStyles[memory.category] ?? categoryStyles.OTHER;

          return (
            <Paper
              key={memory.id}
              variant="outlined"
              sx={{
                ...cardSx,
                p: { xs: 2, sm: 2.5 },
                bgcolor: memory.active ? "#fff" : "#F8FAFC",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1.5 }}>
                <Chip
                  size="small"
                  label={formatCategory(memory.category)}
                  sx={{ color: style.color, bgcolor: style.bg, fontWeight: 600 }}
                />
                <Rating
                  size="small"
                  readOnly
                  value={memory.importance}
                  aria-label={`Importance ${memory.importance} of 5`}
                />

                <Box sx={{ flex: 1 }} />

                <Tooltip
                  title={memory.active ? "Deactivate memory" : "Activate memory"}
                >
                  <Switch
                    checked={memory.active}
                    onChange={() => void handleToggleStatus(memory)}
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
              </Box>

              <Typography
                sx={{
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                  lineHeight: 1.7,
                  color: memory.active ? "text.primary" : "text.secondary",
                }}
              >
                {memory.content}
              </Typography>

              <Box
                sx={{
                  mt: 1.5,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 1,
                }}
              >
                <Typography variant="caption" color="text.secondary">
                  {memory.sourceType === "MANUAL"
                    ? "Manually added"
                    : "From conversation"}
                  {" · "}
                  {formatDate(memory.updatedAt)}
                  {!memory.active && " · Inactive"}
                </Typography>

                <Box sx={{ display: "flex", flexShrink: 0 }}>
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
                      onClick={() => setPendingDelete(memory)}
                      aria-label="Delete memory"
                      sx={{
                        "&:hover": { color: "error.main", bgcolor: "#FEF2F2" },
                      }}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              </Box>
            </Paper>
          );
        })}
      </Stack>
    )}

      {/* DELETE CONFIRMATION */}
      <Dialog
        open={pendingDelete !== null}
        onClose={() => {
          if (!deleting) setPendingDelete(null);
        }}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Delete memory?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This will permanently delete the memory. This action cannot be
            undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            color="inherit"
            onClick={() => setPendingDelete(null)}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            disabled={deleting}
            onClick={() => pendingDelete && void handleDelete(pendingDelete)}
          >
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ADD / EDIT */}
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
              <Typography variant="body2" sx={{ mb: 0.5, fontWeight: 600 }}>
                Importance
              </Typography>

              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                <Rating
                  name="importance"
                  value={form.importance}
                  onChange={(_, value) => {
                    if (value) {
                      setForm((previous) => ({
                        ...previous,
                        importance: value,
                      }));
                    }
                  }}
                />
                <Typography variant="caption" color="text.secondary">
                  {form.importance}/5 (1 is low, 5 is high)
                </Typography>
              </Box>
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
    </>
  );
}