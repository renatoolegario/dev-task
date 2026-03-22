import React, { useEffect, useState } from "react";
import Head from "next/head";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AdminPanelSettingsRoundedIcon from "@mui/icons-material/AdminPanelSettingsRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import LockOpenRoundedIcon from "@mui/icons-material/LockOpenRounded";
import AdminOndeManager from "../../components/task/AdminOndeManager";
import TaskBoard from "../../components/task/TaskBoard";
import { requestApi } from "../../utils/requestApi";

export default function TaskAdminPage() {
  const [loadingSession, setLoadingSession] = useState(true);
  const [authenticating, setAuthenticating] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [whereReloadKey, setWhereReloadKey] = useState(0);

  useEffect(() => {
    void (async () => {
      setLoadingSession(true);

      try {
        const payload = await requestApi("/api/admin/session");
        setAuthenticated(Boolean(payload?.authenticated));
      } catch (requestError) {
        setError(requestError.message || "Erro ao validar sessao admin.");
      } finally {
        setLoadingSession(false);
      }
    })();
  }, []);

  const handleLogin = async () => {
    if (authenticating) return;

    setAuthenticating(true);
    setError("");

    try {
      await requestApi("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      setAuthenticated(true);
      setPassword("");
    } catch (requestError) {
      setError(requestError.message || "Nao foi possivel autenticar.");
    } finally {
      setAuthenticating(false);
    }
  };

  const handleLogout = async () => {
    try {
      await requestApi("/api/admin/session", { method: "DELETE" });
      setAuthenticated(false);
      setError("");
      setWhereReloadKey(0);
    } catch (requestError) {
      setError(requestError.message || "Nao foi possivel encerrar a sessao.");
    }
  };

  return (
    <>
      <Head>
        <title>Tasks - Admin</title>
      </Head>

      <Container maxWidth="xl" sx={{ py: 4 }}>
        {loadingSession ? (
          <Stack spacing={1} alignItems="center" sx={{ py: 8 }}>
            <CircularProgress />
            <Typography variant="body2" color="text.secondary">
              Validando sessao administrativa...
            </Typography>
          </Stack>
        ) : !authenticated ? (
          <Box sx={{ maxWidth: 560, mx: "auto" }}>
            <Paper
              variant="outlined"
              sx={{ p: { xs: 3, md: 4 }, borderRadius: 4 }}
            >
              <Stack spacing={2.5}>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <AdminPanelSettingsRoundedIcon color="primary" />
                  <Typography variant="h5" fontWeight={700}>
                    Acesso administrativo
                  </Typography>
                </Stack>

                <Typography variant="body2" color="text.secondary">
                  Informe a senha definida em <strong>PASSWORD_ADMIN</strong>{" "}
                  para liberar atualização de tasks, copy de prompt e cadastro
                  de Onde.
                </Typography>

                {error ? <Alert severity="error">{error}</Alert> : null}

                <TextField
                  label="Senha administrativa"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      void handleLogin();
                    }
                  }}
                  fullWidth
                />

                <Button
                  variant="contained"
                  startIcon={<LockOpenRoundedIcon />}
                  onClick={handleLogin}
                  disabled={authenticating}
                >
                  {authenticating ? "Validando..." : "Entrar no admin"}
                </Button>
              </Stack>
            </Paper>
          </Box>
        ) : (
          <Stack spacing={2.5}>
            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
              <Stack
                direction={{ xs: "column", md: "row" }}
                spacing={2}
                justifyContent="space-between"
                alignItems={{ xs: "stretch", md: "center" }}
              >
                <Box>
                  <Typography variant="h5" fontWeight={700}>
                    Admin de Tasks
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 0.5 }}
                  >
                    Sessao administrativa ativa para operar tasks, prompts e
                    origens.
                  </Typography>
                </Box>

                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<LogoutRoundedIcon />}
                  onClick={handleLogout}
                >
                  Sair
                </Button>
              </Stack>
            </Paper>

            {error ? <Alert severity="error">{error}</Alert> : null}

            <AdminOndeManager
              onChanged={() => setWhereReloadKey((prev) => prev + 1)}
            />

            <TaskBoard isAdminMode whereOptionsReloadKey={whereReloadKey} />
          </Stack>
        )}
      </Container>
    </>
  );
}
