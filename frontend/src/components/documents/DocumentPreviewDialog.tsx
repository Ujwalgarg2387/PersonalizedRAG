"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
  useMediaQuery,
} from "@mui/material";

import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";

import { documentApi } from "@/lib/documentApi";

export interface PreviewTarget {
  id: string;
  filename: string;
  // Optional: a PDF opens at this page (used by chat citations).
  pageNumber?: number | null;
}

interface DocumentPreviewDialogProps {
  target: PreviewTarget | null;
  onClose: () => void;
}

type PreviewKind = "pdf" | "text" | "none";

// DOCX cannot be rendered by the browser, so it falls back to download.
function previewKind(filename: string): PreviewKind {
  const name = filename.toLowerCase();

  if (name.endsWith(".pdf")) return "pdf";
  if (name.endsWith(".txt")) return "text";

  return "none";
}

export default function DocumentPreviewDialog({
  target,
  onClose,
}: DocumentPreviewDialogProps) {
  const isMobile = useMediaQuery("(max-width: 768px)");

  const [url, setUrl] = useState<string | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [downloadFailed, setDownloadFailed] = useState(false);

  const id = target?.id;
  const filename = target?.filename;
  const kind = filename ? previewKind(filename) : "none";

  useEffect(() => {
    if (!id || !filename) return;

    const fileKind = previewKind(filename);

    if (fileKind === "none") return;

    let cancelled = false;
    let objectUrl: string | null = null;

    const load = async () => {
      try {
        const blob = await documentApi.previewDocument(id);

        if (cancelled) return;

        if (fileKind === "pdf") {
          objectUrl = URL.createObjectURL(
            new Blob([blob], { type: "application/pdf" })
          );
          setUrl(objectUrl);
        } else {
          const limit = 200_000;
          const content = await blob.slice(0, limit).text();

          if (cancelled) return;

          setText(
            blob.size > limit
              ? `${content}\n\n... Preview truncated. Download the file to read the rest.`
              : content
          );
        }
      } catch (err) {
        if (cancelled) return;

        const status = (err as { response?: { status?: number } }).response
          ?.status;

        setError(
          status === 404
            ? "This document is no longer available."
            : "Unable to load the preview. Please try again."
        );
      }
    };

    load();

    return () => {
      cancelled = true;

      // Free the blob URL and reset for the next document.
      if (objectUrl) URL.revokeObjectURL(objectUrl);

      setUrl(null);
      setText(null);
      setError("");
      setDownloadFailed(false);
    };
  }, [id, filename]);

  const handleDownload = async () => {
    if (!target) return;

    setDownloadFailed(false);

    try {
      const blob = await documentApi.downloadDocument(target.id);
      const downloadUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = target.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    } catch {
      setDownloadFailed(true);
    }
  };

  const pageFragment = target?.pageNumber ? `#page=${target.pageNumber}` : "";

  return (
    <Dialog
      open={target !== null}
      onClose={onClose}
      fullWidth
      maxWidth="lg"
      fullScreen={isMobile}
      transitionDuration={{ enter: 150, exit: 0 }}
    >
      <DialogTitle sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>
        {target?.filename}
        {kind === "pdf" && target?.pageNumber ? (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block" }}
          >
            Opened at page {target.pageNumber}
          </Typography>
        ) : null}
      </DialogTitle>

      <DialogContent
        dividers
        sx={{
          p: 0,
          display: "flex",
          flexDirection: "column",
          height: isMobile ? undefined : "70vh",
        }}
      >
        {kind === "none" ? (
          <Box sx={{ m: "auto", p: 4, textAlign: "center" }}>
            <DescriptionOutlinedIcon color="disabled" sx={{ fontSize: 44 }} />
            <Typography sx={{ fontWeight: 600, mt: 1 }}>
              Preview is not available for this file type
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Download the file to open it.
            </Typography>
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ m: 2 }}>
            {error}
          </Alert>
        ) : url ? (
          <Box
            component="iframe"
            src={`${url}${pageFragment}`}
            title={`Preview of ${target?.filename}`}
            sx={{ flex: 1, width: "100%", minHeight: 400, border: 0 }}
          />
        ) : text !== null ? (
          <Box
            component="pre"
            sx={{
              m: 0,
              p: 2,
              flex: 1,
              overflow: "auto",
              font: "inherit",
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
              lineHeight: 1.7,
            }}
          >
            {text}
          </Box>
        ) : (
          <Box sx={{ m: "auto", p: 4 }}>
            <CircularProgress />
          </Box>
        )}
      </DialogContent>

      {downloadFailed && (
        <Alert severity="error" sx={{ mx: 3, mt: 2 }}>
          Unable to download this document.
        </Alert>
      )}

      <DialogActions sx={{ px: 3, pb: 2 }}>
        {url && (
          <Button href={`${url}${pageFragment}`} target="_blank" rel="noopener">
            Open in new tab
          </Button>
        )}
        <Button startIcon={<DownloadOutlinedIcon />} onClick={handleDownload}>
          Download
        </Button>
        <Button variant="contained" onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}