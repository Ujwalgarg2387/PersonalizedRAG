"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import {
    AppBar,
    Avatar,
    Box,
    CircularProgress,
    Container,
    Divider,
    Drawer,
    IconButton,
    List,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    ListSubheader,
    Toolbar,
    Typography,
} from "@mui/material";

import MenuIcon from "@mui/icons-material/Menu";
import LogoutIcon from "@mui/icons-material/Logout";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutlined";

import { useAuthStore } from "@/store/authStore";
import { Brand } from "@/components/AuthShell";
import { settingsNavItems } from "@/components/settings/settingsNav";

const drawerWidth = 256;

const drawerPaperSx = {
    width: drawerWidth,
    boxSizing: "border-box",
    borderColor: "divider",
};

const navButtonSx = {
    mb: 0.5,
    borderRadius: "10px",
    color: "text.secondary",
    "&.Mui-selected, &.Mui-selected:hover": {
        bgcolor: "primary.light",
        color: "primary.main",
    },
};

const appLinks = [
    { label: "Dashboard", href: "/", icon: <DashboardOutlinedIcon /> },
    { label: "AI Chat", href: "/chat", icon: <ChatBubbleOutlineIcon /> },
];

export default function SettingsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const router = useRouter();
    const pathname = usePathname();

    const user = useAuthStore((state) => state.user);
    const logout = useAuthStore((state) => state.logout);
    const accessToken = useAuthStore((state) => state.accessToken);

    const [mobileOpen, setMobileOpen] = useState(false);

    // --------------------------------------------------
    // Auth check (covers every settings page)
    // --------------------------------------------------

    useEffect(() => {
        if (!localStorage.getItem("accessToken")) {
            router.replace("/login");
        }
    }, [router]);

    const handleLogout = () => {
        setMobileOpen(false);
        logout();
        router.replace("/login");
    };

    // "/settings" must match exactly, otherwise it would also
    // be highlighted on every nested settings page.
    const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

    // --------------------------------------------------
    // Sidebar
    // --------------------------------------------------

    const renderLink = (
        item: { label: string; href: string; icon: React.ReactNode },
        selected: boolean
    ) => (
        <ListItemButton
            key={item.href}
            component={Link}
            href={item.href}
            selected={selected}
            aria-current={selected ? "page" : undefined}
            onClick={() => setMobileOpen(false)}
            sx={navButtonSx}
        >
            <ListItemIcon sx={{ minWidth: 40, color: "inherit" }}>
                {item.icon}
            </ListItemIcon>
            <ListItemText
                primary={item.label}
                slotProps={{ primary: { sx: { fontWeight: 600 } } }}
            />
        </ListItemButton>
    );

    const sidebar = (
        <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
            <Box sx={{ px: 3, py: 2.5 }}>
                <Brand />
            </Box>

            <List sx={{ px: 2 }}>
                {appLinks.map((item) => renderLink(item, false))}
            </List>

            <Divider sx={{ mx: 2 }} />

            <List
                sx={{ px: 2 }}
                subheader={
                    <ListSubheader
                        disableSticky
                        sx={{
                            px: 2,
                            bgcolor: "transparent",
                            fontSize: 12,
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.06em",
                        }}
                    >
                        Settings
                    </ListSubheader>
                }
            >
                {settingsNavItems.map((item) =>
                    renderLink(item, isActive(item.href))
                )}
            </List>

            {/* User profile */}
            <Box sx={{ mt: "auto", p: 2 }}>
                <Box
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.25,
                        p: 1.25,
                        border: 1,
                        borderColor: "divider",
                        borderRadius: "12px",
                    }}
                >
                    <Avatar sx={{ bgcolor: "primary.main", width: 36, height: 36 }}>
                        {user?.name?.charAt(0)?.toUpperCase() || "U"}
                    </Avatar>

                    <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                            {user?.name || "User"}
                        </Typography>
                        <Typography
                            variant="caption"
                            color="text.secondary"
                            noWrap
                            sx={{ display: "block" }}
                        >
                            {user?.email || ""}
                        </Typography>
                    </Box>

                    <IconButton
                        size="small"
                        onClick={handleLogout}
                        title="Sign out"
                        aria-label="Sign out"
                    >
                        <LogoutIcon fontSize="small" />
                    </IconButton>
                </Box>
            </Box>
        </Box>
    );

    // --------------------------------------------------
    // Layout
    // --------------------------------------------------

    return (
        <Box sx={{ display: "flex", minHeight: "100dvh", bgcolor: "background.default" }}>
            {/* Mobile top bar */}
            <AppBar
                position="fixed"
                color="inherit"
                elevation={0}
                sx={{
                    display: { md: "none" },
                    borderBottom: 1,
                    borderColor: "divider",
                }}
            >
                <Toolbar sx={{ gap: 1.5 }}>
                    <IconButton
                        edge="start"
                        aria-label="Open settings menu"
                        onClick={() => setMobileOpen(true)}
                    >
                        <MenuIcon />
                    </IconButton>
                    <Brand />
                </Toolbar>
            </AppBar>

            <Box component="nav" sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}>
                <Drawer
                    variant="temporary"
                    open={mobileOpen}
                    onClose={() => setMobileOpen(false)}
                    sx={{
                        display: { xs: "block", md: "none" },
                        "& .MuiDrawer-paper": drawerPaperSx,
                    }}
                >
                    {sidebar}
                </Drawer>

                <Drawer
                    variant="permanent"
                    sx={{
                        display: { xs: "none", md: "block" },
                        "& .MuiDrawer-paper": drawerPaperSx,
                    }}
                >
                    {sidebar}
                </Drawer>
            </Box>

            {/* Right side: the selected settings section */}
            <Box component="main" sx={{ flexGrow: 1, minWidth: 0 }}>
                <Toolbar sx={{ display: { md: "none" } }} />

                <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
                    {children}
                </Container>
            </Box>
        </Box>
    );
}