"use client";

import { useEffect, useState } from "react";
import { Box, CircularProgress, IconButton, Paper, Typography } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import CloseIcon from "@mui/icons-material/Close";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";

export type PipelinePhase = "uploading" | "indexing" | "done" | "failed";

const steps = [
  { title: "Upload", text: "Sending your file securely to your workspace" },
  { title: "Read", text: "Extracting text from the document" },
  { title: "Chunk", text: "Splitting the text into passages" },
  { title: "Embed", text: "Converting each passage into numbers" },
  { title: "Store", text: "Saving the index so it can be searched" },
];

const layerColors = ["#FBBF24", "#2DD4BF", "#F472B6"];
const wordWidths = [
  [22, 14, 26, 12, 18],
  [16, 28, 12, 22, 14],
  [26, 12, 18, 20, 16],
  [12, 22, 24, 14, 20],
  [20, 18, 12, 28, 14],
  [24, 16, 20, 12, 10],
];

// The same 30 blocks are used in every step, so they morph instead of swapping.
const blocks = wordWidths.flatMap((line, row) =>
  line.map((width, col) => ({
    row,
    col,
    width,
    x: 16 + line.slice(0, col).reduce((sum, w) => sum + w + 4, 0),
    index: row * 5 + col,
  }))
);

const sway = keyframes`
  0%, 100% { transform: rotateX(56deg) rotateZ(34deg); }
  50% { transform: rotateX(56deg) rotateZ(46deg); }
`;
const scan = keyframes`
  0%, 100% { transform: translate3d(0, 8px, 14px); }
  50% { transform: translate3d(0, 128px, 14px); }
`;
const arrive = keyframes`
  from { opacity: 0; translate: 0 60px; }
  to { opacity: 1; translate: 0 0; }
`;

const ease = "all .8s cubic-bezier(.7, 0, .2, 1)";

// Position (x, y, z) and size (w, h, depth) of one block at a given step.
function layout(block: (typeof blocks)[number], step: number) {
  const group = Math.floor(block.row / 2);
  const cell = (block.row % 2) * 5 + block.col;
  const value = ((block.index * 37) % 65) / 65;
  const color = layerColors[group];

  if (step < 2) {
    return {
      x: block.x, y: 18 + block.row * 19, z: 1, w: block.width, h: 6, d: 2,
      color: step === 1 ? "#6366F1" : "#A5B4FC",
    };
  }
  if (step === 2) {
    // Three passages lift apart into floating layers
    return {
      x: block.x, y: 52 + (block.row % 2) * 22, z: group * 42, w: block.width, h: 10, d: 7,
      color,
    };
  }
  if (step === 3) {
    // Each passage becomes a row of columns: its vector
    return {
      x: 6 + cell * 13, y: 22 + group * 44, z: 0, w: 10, h: 10, d: 6 + value * 38,
      color,
    };
  }
  // Everything packs into one solid block: the index
  return {
    x: 28 + (cell % 5) * 17, y: 52 + Math.floor(cell / 5) * 18, z: group * 17,
    w: 15, h: 16, d: 13, color,
  };
}

function Block({ block, step }: { block: (typeof blocks)[number]; step: number }) {
  const { x, y, z, w, h, d, color } = layout(block, step);
  const delay = `${block.index * (step === 1 ? 35 : 12)}ms`;
  const face = {
    position: "absolute" as const,
    backgroundColor: color,
    transition: ease,
    transitionDelay: delay,
  };

  return (
    <div
      style={{
        position: "absolute",
        width: w,
        height: h,
        transformStyle: "preserve-3d",
        transform: `translate3d(${x}px, ${y}px, ${z}px)`,
        transition: ease,
        transitionDelay: delay,
      }}
    >
      {/* top */}
      <div style={{ ...face, width: w, height: h, transform: `translateZ(${d}px)` }} />
      {/* front */}
      <div
        style={{
          ...face, top: h, width: w, height: d, filter: "brightness(.75)",
          transformOrigin: "top", transform: "rotateX(90deg)",
        }}
      />
      {/* side */}
      <div
        style={{
          ...face, left: w, width: d, height: h, filter: "brightness(.55)",
          transformOrigin: "left", transform: "rotateY(-90deg)",
        }}
      />
    </div>
  );
}

export default function IndexingPipeline({
  phase,
  filename,
  onClose,
}: {
  phase: PipelinePhase;
  filename: string;
  onClose: () => void;
}) {
  const [step, setStep] = useState(0);
  const [seconds, setSeconds] = useState(0);

  const failed = phase === "failed";
  const complete = step === steps.length;

  // The backend does not report progress, so the middle steps are timed.
  // The last step only completes when the API succeeds.
  useEffect(() => {
    if (phase === "uploading" || phase === "failed") return;

    const limit = phase === "done" ? steps.length : steps.length - 1;
    if (step >= limit) return;

    const delay = phase === "done" ? 900 : step === 0 ? 700 : 2400;
    const timer = setTimeout(() => setStep((s) => s + 1), delay);

    return () => clearTimeout(timer);
  }, [phase, step]);

  // Real elapsed time
  useEffect(() => {
    if (complete || failed) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [complete, failed]);

  const heading = failed
    ? "Indexing failed"
    : complete
      ? "Ready to chat"
      : "Preparing your document";

  return (
    <Paper
      variant="outlined"
      sx={{
        mt: 2,
        overflow: "hidden",
        borderRadius: "16px",
        "@media (prefers-reduced-motion: reduce)": {
          "& *": { animation: "none !important", transition: "none !important" },
        },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 2, py: 1.5 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography role="status" sx={{ fontWeight: 700 }}>
            {heading}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block" }}>
            {filename}
          </Typography>
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }}>
          {seconds}s
        </Typography>
        {(complete || failed) && (
          <IconButton size="small" onClick={onClose} aria-label="Close progress">
            <CloseIcon fontSize="small" />
          </IconButton>
        )}
      </Box>

      <Box sx={{ display: "flex", flexWrap: "wrap", borderTop: 1, borderColor: "divider" }}>
        {/* 3D stage */}
        <Box
          aria-hidden
          sx={{
            flex: "1 1 260px",
            height: 260,
            display: "grid",
            placeItems: "center",
            overflow: "hidden",
            perspective: "900px",
            background: "radial-gradient(circle at 50% 60%, #312E81, #0F0E2A 75%)",
            filter: failed ? "grayscale(1)" : "none",
            transition: "filter .5s",
          }}
        >
          <Box sx={{ transformStyle: "preserve-3d", animation: `${arrive} .8s ease-out` }}>
            <Box
              sx={{
                position: "relative",
                width: 140,
                height: 140,
                mt: 4,
                transformStyle: "preserve-3d",
                transform: "rotateX(56deg) rotateZ(40deg)",
                animation: failed ? "none" : `${sway} 8s ease-in-out infinite`,
              }}
            >
              {/* Floor: a sheet of paper first, then a faint platform */}
              <Box
                sx={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: "8px",
                  bgcolor: step < 2 ? "#fff" : "rgba(165,180,252,0.12)",
                  boxShadow: "0 0 40px rgba(129,140,248,0.5)",
                  transition: "background-color .6s",
                }}
              />
              {blocks.map((block) => (
                <Block key={block.index} block={block} step={step} />
              ))}
              {step === 1 && !failed && (
                <Box
                  sx={{
                    position: "absolute",
                    left: -8,
                    top: 0,
                    width: 156,
                    height: 4,
                    bgcolor: "#22D3EE",
                    boxShadow: "0 0 16px 6px rgba(34,211,238,0.6)",
                    animation: `${scan} 2s ease-in-out infinite`,
                  }}
                />
              )}
            </Box>
          </Box>
        </Box>

        {/* Step list */}
        <Box component="ol" sx={{ flex: "1 1 220px", m: 0, p: 2, listStyle: "none" }}>
          {steps.map((item, i) => {
            const active = i === step;
            return (
              <Box
                component="li"
                key={item.title}
                aria-current={active ? "step" : undefined}
                sx={{ display: "flex", gap: 1.5, minHeight: 45 }}
              >
                <Box sx={{ width: 20, display: "flex", flexDirection: "column", alignItems: "center" }}>
                  {i < step ? (
                    <CheckCircleIcon color="success" sx={{ fontSize: 20 }} />
                  ) : active && failed ? (
                    <ErrorIcon color="error" sx={{ fontSize: 20 }} />
                  ) : active ? (
                    <CircularProgress size={18} />
                  ) : (
                    <Box sx={{ width: 18, height: 18, borderRadius: "50%", border: "2px solid #CBD5E1" }} />
                  )}
                  {i < steps.length - 1 && (
                    <Box sx={{ flex: 1, width: 2, my: 0.25, bgcolor: i < step ? "success.main" : "divider" }} />
                  )}
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography
                    variant="body2"
                    color={i <= step ? "text.primary" : "text.secondary"}
                    sx={{ fontWeight: active ? 700 : 500 }}
                  >
                    {item.title}
                  </Typography>
                  {active && (
                    <Typography variant="caption" color={failed ? "error" : "text.secondary"} sx={{ display: "block", pb: 1 }}>
                      {failed ? "Use Retry indexing in the document list." : item.text}
                    </Typography>
                  )}
                </Box>
              </Box>
            );
          })}
        </Box>
      </Box>
    </Paper>
  );
}