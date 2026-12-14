"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  LinearProgress,
  TextField,
  Typography,
} from "@mui/material";
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import MailOutlinedIcon from "@mui/icons-material/MailOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";

import api from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import AuthShell from "@/components/AuthShell";

export default function RegisterPage() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // A simple visual hint only; it does not block submission.
  const strength = [
    password.length >= 8,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;

  const tooShort = password.length < 8;
  const strengthLabel = tooShort
    ? "Too short"
    : ["Weak", "Weak", "Fair", "Good", "Strong"][strength];
  const strengthColor = tooShort ? "error" : strength >= 3 ? "success" : "warning";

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
      setShowPassword(false);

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
    <AuthShell
      title="Create your account"
      subtitle="Get started with your personalized AI assistant."
    >
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Box component="form" onSubmit={handleRegister}>
        <TextField
          label="Full name"
          autoComplete="name"
          fullWidth
          required
          margin="normal"
          value={name}
          onChange={(e) => setName(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <PersonOutlinedIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />

        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          fullWidth
          required
          margin="normal"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <MailOutlinedIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />

        <TextField
          label="Password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          fullWidth
          required
          margin="normal"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          helperText="Use 8 to 72 characters."
          slotProps={{
            htmlInput: { minLength: 8, maxLength: 72 },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <LockOutlinedIcon fontSize="small" />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    edge="end"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((value) => !value)}
                  >
                    {showPassword ? (
                      <VisibilityOffOutlinedIcon fontSize="small" />
                    ) : (
                      <VisibilityOutlinedIcon fontSize="small" />
                    )}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />

        {password && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mt: 0.5 }}>
            <LinearProgress
              variant="determinate"
              value={tooShort ? 15 : Math.max(strength, 1) * 25}
              color={strengthColor}
              aria-label="Password strength"
              sx={{ flex: 1, height: 6, borderRadius: "12px" }}
            />
            <Typography variant="caption" color="text.secondary">
              {strengthLabel}
            </Typography>
          </Box>
        )}

        <Button
          type="submit"
          variant="contained"
          fullWidth
          size="large"
          disabled={loading}
          startIcon={
            loading ? <CircularProgress size={18} color="inherit" /> : null
          }
          sx={{ mt: 3, py: 1.3 }}
        >
          {loading ? "Creating account..." : "Create account"}
        </Button>
      </Box>

      <Typography color="text.secondary" sx={{ textAlign: "center", mt: 3 }}>
        Already have an account?{" "}
        <Box
          component={Link}
          href="/login"
          sx={{ color: "primary.main", fontWeight: 600, textDecoration: "none" }}
        >
          Sign in
        </Box>
      </Typography>
    </AuthShell>
  );
}