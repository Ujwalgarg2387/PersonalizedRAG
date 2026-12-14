import type { ReactNode } from "react";

import { Box, Typography } from "@mui/material";

interface SettingsHeaderProps {
    icon: ReactNode;
    title: string;
    description: string;
    action?: ReactNode;
}

// Gradient banner shared by every settings section.
export default function SettingsHeader({
    icon,
    title,
    description,
    action,
}: SettingsHeaderProps) {
    return (
        <Box
            sx={{
                p: { xs: 3, md: 4 },
                mb: 3,
                borderRadius: "20px",
                color: "#fff",
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                alignItems: { xs: "flex-start", sm: "center" },
                justifyContent: "space-between",
                gap: 3,
                background:
                    "radial-gradient(circle at 90% 0%, rgba(165,180,252,0.4), transparent 45%), linear-gradient(120deg, #312E81 0%, #4F46E5 100%)",
            }}
        >
            <Box sx={{ minWidth: 0 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                    {icon}
                    <Typography variant="h4" component="h1">
                        {title}
                    </Typography>
                </Box>

                <Typography sx={{ mt: 1, color: "#E0E7FF" }}>
                    {description}
                </Typography>
            </Box>

            {action}
        </Box>
    );
}