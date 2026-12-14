import type { ReactNode } from "react";

import TuneIcon from "@mui/icons-material/Tune";
import MemoryIcon from "@mui/icons-material/Memory";

export interface SettingsNavItem {
    label: string;
    href: string;
    icon: ReactNode;
}

// To add a new settings section:
// 1. Add an entry to this list.
// 2. Create the matching page, e.g. app/settings/<name>/page.tsx
export const settingsNavItems: SettingsNavItem[] = [
    {
        label: "Personalization",
        href: "/settings/personalization",
        icon: <TuneIcon />,
    },
    {
        label: "Memories",
        href: "/settings/memories",
        icon: <MemoryIcon />,
    },
];