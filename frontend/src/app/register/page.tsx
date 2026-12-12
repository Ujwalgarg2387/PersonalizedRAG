"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    Alert,
    Box,
    Button,
    Container,
    Paper,
    TextField,
    Typography,
} from "@mui/material";

import api from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

export default function RegisterPage() {
    const router = useRouter();
    const login = useAuthStore((state) => state.login);

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
        const response = await api.post("/auth/register", {
            name,
            email,
            password,
        });

        login(response.data.accessToken, response.data.user);

        // The page may be kept alive (hidden) after navigation,
        // so wipe the form before leaving it.
        setName("");
        setEmail("");
        setPassword("");

        // Remove focus while the page is still visible, so MUI's
// focused state is reset before the page gets hidden.
(document.activeElement as HTMLElement | null)?.blur();

        router.push("/");
    } catch (err: any) {
        setError(
            err.response?.data?.message ||
            "Registration failed. Please try again."
        );
    } finally {
        setLoading(false);
    }
};

    return (
        <Container maxWidth="sm">
            <Box
                sx={{
                    minHeight: "100vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                }}
            >
                <Paper elevation={3} sx={{ p: 5, width: "100%" }}>
                    <Typography variant="h4" gutterBottom>
                        Create your account
                    </Typography>

                    <Typography color="text.secondary" sx={{ mb: 3 }}>
                        Get started with your personalized AI assistant.
                    </Typography>

                    {error && (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            {error}
                        </Alert>
                    )}

                    <Box component="form" onSubmit={handleRegister}>
                        <TextField
                            label="Full name"
                            fullWidth
                            required
                            margin="normal"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />

                        <TextField
                            label="Email"
                            type="email"
                            fullWidth
                            required
                            margin="normal"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />

                        <TextField
                            label="Password"
                            type="password"
                            fullWidth
                            required
                            margin="normal"
                            slotProps={{
                                htmlInput: {
                                    minLength: 8,
                                    maxLength: 72,
                                },
                            }}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />

                        <Button
                            type="submit"
                            variant="contained"
                            fullWidth
                            size="large"
                            disabled={loading}
                            sx={{ mt: 3, py: 1.3 }}
                        >
                            {loading ? "Creating account..." : "Create account"}
                        </Button>
                    </Box>

                    <Typography sx={{ textAlign: "center", mt: 3 }}>
                        Already have an account?{" "}
                        <Link href="/login">Sign in</Link>
                    </Typography>
                </Paper>
            </Box>
        </Container>
    );
}