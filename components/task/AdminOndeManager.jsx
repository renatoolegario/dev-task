import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import {
  formatDirectoriesForTextarea,
  splitLinesToArray,
  truncarDescricao,
} from "../../utils/taskConstants";
import { requestApi } from "../../utils/requestApi";

const estadoInicialFormulario = {
  open: false,
  id: null,
  nome: "",
  diretorios: "",
  promptTemplate: "",
  ativo: true,
};

function resumoDiretorios(diretorios) {
  if (!Array.isArray(diretorios) || !diretorios.length) {
    return "Sem pastas cadastradas";
  }

  return diretorios.join(", ");
}

export default function AdminOndeManager({ onChanged }) {
  const [ondes, setOndes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState(estadoInicialFormulario);

  const totalAtivos = useMemo(
    () => ondes.filter((item) => item.ativo).length,
    [ondes],
  );

  const loadOndes = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const payload = await requestApi("/api/onde?all=1");
      setOndes(Array.isArray(payload?.ondes) ? payload.ondes : []);
    } catch (requestError) {
      setError(requestError.message || "Erro ao carregar ondes.");
      setOndes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOndes();
  }, [loadOndes]);

  const openCreate = () => {
    setMessage(null);
    setForm({ ...estadoInicialFormulario, open: true });
  };

  const openEdit = (onde) => {
    setMessage(null);
    setForm({
      open: true,
      id: Number(onde.id),
      nome: onde.nome || "",
      diretorios: formatDirectoriesForTextarea(onde.diretorios),
      promptTemplate: onde.prompt_template || "",
      ativo: Boolean(onde.ativo),
    });
  };

  const closeForm = () => {
    if (saving) return;
    setForm(estadoInicialFormulario);
  };

  const handleSubmit = async () => {
    if (saving) return;

    setSaving(true);
    setMessage(null);
    setError("");

    try {
      const body = {
        nome: form.nome,
        diretorios: splitLinesToArray(form.diretorios),
        prompt_template: form.promptTemplate,
        ativo: form.ativo,
      };

      if (form.id) {
        await requestApi("/api/onde", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...body, id: form.id }),
        });
      } else {
        await requestApi("/api/onde", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      }

      setMessage({
        tipo: "success",
        texto: form.id
          ? "Onde atualizado com sucesso."
          : "Onde cadastrado com sucesso.",
      });
      setForm(estadoInicialFormulario);
      await loadOndes();
      onChanged?.();
    } catch (requestError) {
      setError(requestError.message || "Erro ao salvar Onde.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (onde) => {
    if (!window.confirm(`Deseja remover o Onde "${onde.nome}"?`)) {
      return;
    }

    setError("");
    setMessage(null);

    try {
      await requestApi(`/api/onde?id=${onde.id}`, {
        method: "DELETE",
      });
      setMessage({
        tipo: "success",
        texto: "Onde removido com sucesso.",
      });
      await loadOndes();
      onChanged?.();
    } catch (requestError) {
      setError(requestError.message || "Erro ao remover Onde.");
    }
  };

  return (
    <>
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
        <Stack spacing={2}>
          <Stack
            direction={{ xs: "column", lg: "row" }}
            spacing={2}
            justifyContent="space-between"
            alignItems={{ xs: "stretch", lg: "center" }}
          >
            <Box>
              <Typography variant="h6" fontWeight={700}>
                Cadastro de Onde
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.5 }}
              >
                Configure as origens, pastas de referencia e o texto extra que
                entra no Copy do prompt administrativo.
              </Typography>
            </Box>

            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Chip label={`Total: ${ondes.length}`} variant="outlined" />
              <Chip label={`Ativos: ${totalAtivos}`} color="success" />
              <Button
                variant="outlined"
                startIcon={<RefreshRoundedIcon />}
                onClick={loadOndes}
                disabled={loading}
              >
                Atualizar
              </Button>
              <Button
                variant="contained"
                startIcon={<AddRoundedIcon />}
                onClick={openCreate}
              >
                Novo Onde
              </Button>
            </Stack>
          </Stack>

          {message ? (
            <Alert severity={message.tipo}>{message.texto}</Alert>
          ) : null}
          {error ? <Alert severity="error">{error}</Alert> : null}

          {loading ? (
            <Typography variant="body2" color="text.secondary">
              Carregando ondes...
            </Typography>
          ) : !ondes.length ? (
            <Alert severity="info">
              Nenhum Onde cadastrado ainda. Crie o primeiro para liberar o fluxo
              publico.
            </Alert>
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  xl: "repeat(2, minmax(0, 1fr))",
                },
                gap: 1.5,
              }}
            >
              {ondes.map((onde) => (
                <Paper
                  key={onde.id}
                  variant="outlined"
                  sx={{ p: 2, borderRadius: 3 }}
                >
                  <Stack spacing={1.5}>
                    <Stack
                      direction="row"
                      spacing={1}
                      justifyContent="space-between"
                      alignItems="flex-start"
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="subtitle1" fontWeight={700}>
                          {onde.nome}
                        </Typography>
                        <Chip
                          label={onde.ativo ? "Ativo" : "Inativo"}
                          size="small"
                          color={onde.ativo ? "success" : "default"}
                          sx={{ mt: 0.75 }}
                        />
                      </Box>

                      <Stack direction="row" spacing={0.5}>
                        <Tooltip title="Editar Onde">
                          <IconButton
                            size="small"
                            onClick={() => openEdit(onde)}
                          >
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Remover Onde">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleDelete(onde)}
                          >
                            <DeleteOutlineRoundedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </Stack>

                    <Divider />

                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: "block", mb: 0.5 }}
                      >
                        Pastas de referencia
                      </Typography>
                      <Typography variant="body2">
                        {resumoDiretorios(onde.diretorios)}
                      </Typography>
                    </Box>

                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: "block", mb: 0.5 }}
                      >
                        Prompt extra
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {onde.prompt_template
                          ? truncarDescricao(onde.prompt_template, 180)
                          : "Sem prompt extra cadastrado."}
                      </Typography>
                    </Box>
                  </Stack>
                </Paper>
              ))}
            </Box>
          )}
        </Stack>
      </Paper>

      <Dialog open={form.open} onClose={closeForm} fullWidth maxWidth="md">
        <DialogTitle>{form.id ? "Editar Onde" : "Novo Onde"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Nome"
              value={form.nome}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, nome: event.target.value }))
              }
              fullWidth
              required
            />

            <TextField
              label="Pastas de referencia"
              placeholder={"Uma pasta por linha\nex: dev-task\npages"}
              value={form.diretorios}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  diretorios: event.target.value,
                }))
              }
              fullWidth
              multiline
              minRows={4}
            />

            <TextField
              label="Prompt extra do Copy"
              value={form.promptTemplate}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  promptTemplate: event.target.value,
                }))
              }
              fullWidth
              multiline
              minRows={6}
              placeholder="Esse texto sera incluido no prompt copiado para tasks desta origem."
            />

            <FormControlLabel
              control={
                <Switch
                  checked={form.ativo}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      ativo: event.target.checked,
                    }))
                  }
                />
              }
              label="Onde ativo"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeForm} disabled={saving}>
            Cancelar
          </Button>
          <Button variant="contained" onClick={handleSubmit} disabled={saving}>
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
