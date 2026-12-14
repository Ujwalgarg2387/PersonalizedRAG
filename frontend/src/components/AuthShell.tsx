"use client";

import { Box, Typography } from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";

const features = [
  "Upload PDF, DOCX and TXT files",
  "Ask questions in plain language",
  "Chat with your personal assistant",
];

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
      <Box
        sx={{
          width: 36,
          height: 36,
          borderRadius: "10px",
          display: "grid",
          placeItems: "center",
          color: light ? "primary.main" : "#fff",
          bgcolor: light ? "#fff" : "primary.main",
        }}
      >
        <AutoAwesomeIcon fontSize="small" />
      </Box>
      <Typography
        sx={{
          fontWeight: 700,
          fontSize: "1.1rem",
          color: light ? "#fff" : "text.primary",
        }}
      >
        Personal AI
      </Typography>
    </Box>
  );
}

export default function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "1.05fr 1fr" },
        bgcolor: "#fff",
      }}
    >
      {/* Brand panel (desktop only) */}
      <Box
        sx={{
          display: { xs: "none", md: "flex" },
          flexDirection: "column",
          justifyContent: "space-between",
          gap: 4,
          p: 6,
          color: "#fff",
          background:
            "radial-gradient(circle at 85% 10%, rgba(165,180,252,0.35), transparent 42%), linear-gradient(150deg, #312E81 0%, #4F46E5 100%)",
        }}
      >
        <Brand light />

        <Box sx={{ maxWidth: 460 }}>
          <Typography variant="h3" sx={{ mb: 2, lineHeight: 1.15 }}>
            Your documents, ready to answer.
          </Typography>

          {/* Decorative chat preview */}
          <Box
            aria-hidden
            sx={{
              my: 4,
              p: 2.5,
              borderRadius: "16px",
              bgcolor: "rgba(255,255,255,0.10)",
              border: "1px solid rgba(255,255,255,0.18)",
            }}
          >
            <Box
              sx={{
                ml: "auto",
                width: "fit-content",
                px: 2,
                py: 1.25,
                borderRadius: "14px 14px 4px 14px",
                bgcolor: "#fff",
                color: "#1E1B4B",
              }}
            >
              <Typography variant="body2">
                Summarise my project notes
              </Typography>
            </Box>

            <Box
              sx={{
                mt: 1.5,
                maxWidth: "85%",
                p: 2,
                borderRadius: "14px 14px 14px 4px",
                bgcolor: "rgba(15,23,42,0.28)",
              }}
            >
              {["100%", "88%", "62%"].map((width) => (
                <Box
                  key={width}
                  sx={{
                    width,
                    height: 8,
                    mb: 1,
                    borderRadius: "16px",
                    bgcolor: "rgba(255,255,255,0.45)",
                  }}
                />
              ))}
              <Box
                sx={{
                  mt: 1.5,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 0.75,
                  px: 1.25,
                  py: 0.5,
                  borderRadius: "10px",
                  bgcolor: "rgba(255,255,255,0.14)",
                }}
              >
                <DescriptionOutlinedIcon sx={{ fontSize: 14 }} />
                <Typography variant="caption">project-notes.pdf</Typography>
              </Box>
            </Box>
          </Box>

          {features.map((feature) => (
            <Box
              key={feature}
              sx={{ display: "flex", alignItems: "center", gap: 1.25, mb: 1.25 }}
            >
              <CheckCircleOutlinedIcon fontSize="small" />
              <Typography sx={{ color: "#E0E7FF" }}>{feature}</Typography>
            </Box>
          ))}
        </Box>

        <Typography variant="caption" sx={{ color: "#C7D2FE" }}>
          Personalized AI Assistant
        </Typography>
      </Box>

      {/* Form side */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          px: 3,
          py: 6,
        }}
      >
        <Box sx={{ width: "100%", maxWidth: 400 }}>
          <Box sx={{ display: { xs: "block", md: "none" }, mb: 5 }}>
            <Brand />
          </Box>

          <Typography variant="h4" component="h1">
            {title}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>
            {subtitle}
          </Typography>

          {children}
        </Box>
      </Box>
    </Box>
  );
}