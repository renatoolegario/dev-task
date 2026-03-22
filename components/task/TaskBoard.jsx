import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Drawer,
  FormControl,
  IconButton,
  InputLabel,
  Link,
  MenuItem,
  Pagination,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import AutorenewRoundedIcon from "@mui/icons-material/AutorenewRounded";
import AutoGraphRoundedIcon from "@mui/icons-material/AutoGraphRounded";
import CloseIcon from "@mui/icons-material/Close";
import CopyAllRoundedIcon from "@mui/icons-material/CopyAllRounded";
import EditNoteIcon from "@mui/icons-material/EditNote";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";
import GridViewRoundedIcon from "@mui/icons-material/GridViewRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import HubRoundedIcon from "@mui/icons-material/HubRounded";
import InsightsRoundedIcon from "@mui/icons-material/InsightsRounded";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import LocalCafeOutlinedIcon from "@mui/icons-material/LocalCafeOutlined";
import MapOutlinedIcon from "@mui/icons-material/MapOutlined";
import PendingActionsRoundedIcon from "@mui/icons-material/PendingActionsRounded";
import PhoneIphoneRoundedIcon from "@mui/icons-material/PhoneIphoneRounded";
import PostAddIcon from "@mui/icons-material/PostAdd";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import SmartToyOutlinedIcon from "@mui/icons-material/SmartToyOutlined";
import TaskAltRoundedIcon from "@mui/icons-material/TaskAltRounded";
import TopicOutlinedIcon from "@mui/icons-material/TopicOutlined";
import VisibilityIcon from "@mui/icons-material/Visibility";
import CircularProgress from "@mui/material/CircularProgress";
import {
  formatarTamanhoArquivo,
  getTaskAttachmentUrls,
  normalizeOndeValue,
  STATUS_COLOR_BY_ID,
  STATUS_LABEL_BY_ID,
  STATUS_OPTIONS,
  TASKS_PAGE_SIZE,
  truncarDescricao,
} from "../../utils/taskConstants";
import { buildTaskPrompt } from "../../utils/taskPrompt";
import { requestApi } from "../../utils/requestApi";
import { uploadAttachment } from "../../utils/uploadAttachment";

const STATUS_ICON_BY_ID = {
  1: PendingActionsRoundedIcon,
  2: AutorenewRoundedIcon,
  3: TaskAltRoundedIcon,
};

const estadoInicialCadastro = {
  ondeId: "",
  quem: "",
  descricao: "",
  arquivos: [],
};

const estadoInicialEdicao = {
  open: false,
  id: null,
  status: 1,
  parecer: "",
  gitCommit: "",
};

const estadoInicialEdicaoDados = {
  open: false,
  id: null,
  ondeId: "",
  quem: "",
  descricao: "",
};

const estadoInicialLeituraDescricao = {
  open: false,
  texto: "",
  task: null,
};

const paginacaoInicial = {
  page: 1,
  page_size: TASKS_PAGE_SIZE,
  total_items: 0,
  total_pages: 0,
  has_previous: false,
  has_next: false,
};

const resumoStatusInicial = STATUS_OPTIONS.map((option) => ({
  status: option.value,
  status_label: option.label.toLowerCase(),
  total: 0,
}));

function mergeStatusSummary(summary) {
  const summaryMap = new Map(
    (Array.isArray(summary) ? summary : []).map((item) => [
      Number(item?.status),
      Number(item?.total) || 0,
    ]),
  );

  return STATUS_OPTIONS.map((option) => ({
    status: option.value,
    status_label: option.label.toLowerCase(),
    total: summaryMap.get(option.value) || 0,
  }));
}

function buildTaskApiUrl(query = {}) {
  const searchParams = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") {
      return;
    }

    searchParams.set(key, String(value));
  });

  const queryString = searchParams.toString();
  return queryString ? `/api/task?${queryString}` : "/api/task";
}

function getOndeIcon(name) {
  const normalized = normalizeOndeValue(name).toLowerCase();

  if (normalized.includes("landing")) return HomeRoundedIcon;
  if (normalized.includes("mapa")) return MapOutlinedIcon;
  if (normalized.includes("grafico")) return AutoGraphRoundedIcon;
  if (normalized.includes("api")) return TopicOutlinedIcon;
  if (normalized.includes("chat")) return SmartToyOutlinedIcon;
  if (normalized.includes("admin")) return ForumOutlinedIcon;
  if (normalized.includes("import")) return Inventory2OutlinedIcon;
  if (normalized.includes("pagina")) return HomeRoundedIcon;
  if (normalized.includes("lab")) return ScienceOutlinedIcon;
  if (normalized.includes("amostragem")) return HubRoundedIcon;
  if (normalized.includes("aplicativo")) return PhoneIphoneRoundedIcon;
  if (normalized.includes("coffe")) return LocalCafeOutlinedIcon;
  if (normalized.includes("outros")) return InsightsRoundedIcon;
  if (normalized.includes("geral")) return GridViewRoundedIcon;

  return MapOutlinedIcon;
}

function getStatusVisualTokens(theme, colorKey) {
  const palette = theme.palette[colorKey] || theme.palette.primary;

  return {
    palette,
    accentText: theme.palette.common.black,
    iconBackground: alpha(palette.main, 0.1),
    iconBackgroundActive: alpha(palette.main, 0.18),
    chipBackground: alpha(palette.main, 0.88),
  };
}

async function copiarTexto(texto) {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(texto);
    return;
  }

  if (typeof document !== "undefined") {
    const textarea = document.createElement("textarea");
    textarea.value = texto;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(textarea);

    if (copied) {
      return;
    }
  }

  throw new Error("Nao foi possivel copiar o texto.");
}

export default function TaskBoard({
  isAdminMode = false,
  whereOptionsReloadKey = 0,
}) {
  const [tasks, setTasks] = useState([]);
  const [whereOptions, setWhereOptions] = useState([]);
  const [statusSummary, setStatusSummary] = useState(resumoStatusInicial);
  const [whereSummary, setWhereSummary] = useState([]);
  const [loadingWhereOptions, setLoadingWhereOptions] = useState(true);
  const [loadingStatusSummary, setLoadingStatusSummary] = useState(true);
  const [loadingWhereSummary, setLoadingWhereSummary] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [selectedWhereId, setSelectedWhereId] = useState(null);
  const [paginaAtual, setPaginaAtual] = useState(0);
  const [pagination, setPagination] = useState(paginacaoInicial);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cadastro, setCadastro] = useState(estadoInicialCadastro);
  const [loadingCadastro, setLoadingCadastro] = useState(false);
  const [edicao, setEdicao] = useState(estadoInicialEdicao);
  const [loadingEdicao, setLoadingEdicao] = useState(false);
  const [edicaoDados, setEdicaoDados] = useState(estadoInicialEdicaoDados);
  const [loadingEdicaoDados, setLoadingEdicaoDados] = useState(false);
  const [leituraDescricao, setLeituraDescricao] = useState(
    estadoInicialLeituraDescricao,
  );
  const statusRequestRef = useRef(0);
  const whereRequestRef = useRef(0);
  const listRequestRef = useRef(0);
  const whereOptionsRequestRef = useRef(0);

  const selectedStatusConfig = useMemo(
    () =>
      STATUS_OPTIONS.find(
        (option) => Number(option.value) === Number(selectedStatus),
      ) || null,
    [selectedStatus],
  );

  const totalGeral = useMemo(
    () =>
      statusSummary.reduce((acc, item) => acc + (Number(item?.total) || 0), 0),
    [statusSummary],
  );

  const totalStatusSelecionado = useMemo(() => {
    const item = statusSummary.find(
      (statusItem) => Number(statusItem.status) === Number(selectedStatus),
    );

    return Number(item?.total) || 0;
  }, [selectedStatus, statusSummary]);

  const selectedWhereSummary = useMemo(
    () =>
      whereSummary.find(
        (item) => Number(item.onde_id) === Number(selectedWhereId),
      ) || null,
    [selectedWhereId, whereSummary],
  );

  const formWhereOptions = useMemo(() => {
    const source = Array.isArray(whereOptions) ? whereOptions : [];

    if (isAdminMode) {
      return source;
    }

    return source.filter((item) => item.ativo);
  }, [isAdminMode, whereOptions]);

  const exibindoInicio =
    pagination.total_items > 0
      ? (Math.max(Number(pagination.page) || 1, 1) - 1) *
          (Number(pagination.page_size) || TASKS_PAGE_SIZE) +
        1
      : 0;
  const exibindoFim =
    pagination.total_items > 0
      ? Math.min(
          (Number(pagination.page) || 1) *
            (Number(pagination.page_size) || TASKS_PAGE_SIZE),
          Number(pagination.total_items) || 0,
        )
      : 0;

  const exibirTabela = Boolean(selectedStatus && selectedWhereId);

  const carregarWhereOptions = useCallback(async () => {
    const requestId = ++whereOptionsRequestRef.current;
    setLoadingWhereOptions(true);

    try {
      const payload = await requestApi(
        isAdminMode ? "/api/onde?all=1" : "/api/onde",
      );
      const options = Array.isArray(payload?.ondes) ? payload.ondes : [];

      if (whereOptionsRequestRef.current === requestId) {
        setWhereOptions(options);
        setCadastro((prev) => ({
          ...prev,
          ondeId: prev.ondeId || String(options[0]?.id || ""),
        }));
      }
    } catch (requestError) {
      if (whereOptionsRequestRef.current === requestId) {
        setWhereOptions([]);
        setError(requestError.message || "Erro ao carregar ondes.");
      }
    } finally {
      if (whereOptionsRequestRef.current === requestId) {
        setLoadingWhereOptions(false);
      }
    }
  }, [isAdminMode]);

  const carregarResumoStatus = useCallback(async () => {
    const requestId = ++statusRequestRef.current;
    setLoadingStatusSummary(true);
    setError("");

    try {
      const payload = await requestApi(buildTaskApiUrl());
      const summary = mergeStatusSummary(payload?.summary);

      if (statusRequestRef.current === requestId) {
        setStatusSummary(summary);
      }
    } catch (requestError) {
      if (statusRequestRef.current === requestId) {
        setStatusSummary(resumoStatusInicial);
        setError(requestError.message || "Erro ao carregar resumo.");
      }
    } finally {
      if (statusRequestRef.current === requestId) {
        setLoadingStatusSummary(false);
      }
    }
  }, []);

  const carregarResumoOnde = useCallback(async (status) => {
    if (!status) {
      setWhereSummary([]);
      return [];
    }

    const requestId = ++whereRequestRef.current;
    setLoadingWhereSummary(true);
    setError("");

    try {
      const payload = await requestApi(buildTaskApiUrl({ status }));
      const groups = Array.isArray(payload?.groups) ? payload.groups : [];

      if (whereRequestRef.current === requestId) {
        setWhereSummary(groups);
      }

      return groups;
    } catch (requestError) {
      if (whereRequestRef.current === requestId) {
        setWhereSummary([]);
        setError(requestError.message || "Erro ao carregar resumo por Onde.");
      }

      return [];
    } finally {
      if (whereRequestRef.current === requestId) {
        setLoadingWhereSummary(false);
      }
    }
  }, []);

  const carregarTasks = useCallback(async ({ status, ondeId, page }) => {
    if (!status || !ondeId) {
      setTasks([]);
      setPagination(paginacaoInicial);
      return null;
    }

    const requestId = ++listRequestRef.current;
    setLoadingList(true);
    setError("");

    try {
      const payload = await requestApi(
        buildTaskApiUrl({
          status,
          ondeId,
          page,
          pageSize: TASKS_PAGE_SIZE,
        }),
      );
      const nextTasks = Array.isArray(payload?.tasks) ? payload.tasks : [];
      const nextPagination = {
        ...paginacaoInicial,
        ...(payload?.pagination || {}),
        page: Number(payload?.pagination?.page) || 1,
        page_size: Number(payload?.pagination?.page_size) || TASKS_PAGE_SIZE,
        total_items: Number(payload?.pagination?.total_items) || 0,
        total_pages: Number(payload?.pagination?.total_pages) || 0,
        has_previous: Boolean(payload?.pagination?.has_previous),
        has_next: Boolean(payload?.pagination?.has_next),
      };

      if (listRequestRef.current === requestId) {
        setTasks(nextTasks);
        setPagination(nextPagination);
      }

      return { tasks: nextTasks, pagination: nextPagination };
    } catch (requestError) {
      if (listRequestRef.current === requestId) {
        setTasks([]);
        setPagination(paginacaoInicial);
        setError(requestError.message || "Erro ao carregar tasks.");
      }

      return null;
    } finally {
      if (listRequestRef.current === requestId) {
        setLoadingList(false);
      }
    }
  }, []);

  const refreshCurrentView = useCallback(
    async ({ forcePage } = {}) => {
      await carregarWhereOptions();
      await carregarResumoStatus();

      if (!selectedStatus) {
        return;
      }

      const groups = await carregarResumoOnde(selectedStatus);

      if (!selectedWhereId) {
        return;
      }

      const whereStillExists = groups.some(
        (item) => Number(item.onde_id) === Number(selectedWhereId),
      );

      if (!whereStillExists) {
        setSelectedWhereId(null);
        setTasks([]);
        setPagination(paginacaoInicial);
        setPaginaAtual(0);
        return;
      }

      const result = await carregarTasks({
        status: selectedStatus,
        ondeId: selectedWhereId,
        page:
          Number.isInteger(forcePage) && forcePage > 0
            ? forcePage
            : paginaAtual + 1,
      });

      if (
        result?.pagination?.page &&
        result.pagination.page - 1 !== paginaAtual
      ) {
        setPaginaAtual(result.pagination.page - 1);
      }
    },
    [
      carregarResumoOnde,
      carregarResumoStatus,
      carregarTasks,
      carregarWhereOptions,
      paginaAtual,
      selectedStatus,
      selectedWhereId,
    ],
  );

  useEffect(() => {
    void carregarWhereOptions();
  }, [carregarWhereOptions, whereOptionsReloadKey]);

  useEffect(() => {
    if (!whereOptionsReloadKey) {
      return;
    }

    void refreshCurrentView({
      forcePage: Number(pagination.page) || 1,
    });
  }, [pagination.page, refreshCurrentView, whereOptionsReloadKey]);

  useEffect(() => {
    void carregarResumoStatus();
  }, [carregarResumoStatus]);

  useEffect(() => {
    if (!selectedStatus) {
      setWhereSummary([]);
      setSelectedWhereId(null);
      setTasks([]);
      setPagination(paginacaoInicial);
      setPaginaAtual(0);
      return;
    }

    void (async () => {
      const groups = await carregarResumoOnde(selectedStatus);

      if (!selectedWhereId) {
        return;
      }

      const selectedStillExists = groups.some(
        (item) => Number(item.onde_id) === Number(selectedWhereId),
      );

      if (!selectedStillExists) {
        setSelectedWhereId(null);
        setTasks([]);
        setPagination(paginacaoInicial);
        setPaginaAtual(0);
      }
    })();
  }, [carregarResumoOnde, selectedStatus, selectedWhereId]);

  useEffect(() => {
    if (!selectedStatus || !selectedWhereId) {
      setTasks([]);
      setPagination(paginacaoInicial);
      return;
    }

    void (async () => {
      const result = await carregarTasks({
        status: selectedStatus,
        ondeId: selectedWhereId,
        page: paginaAtual + 1,
      });

      if (
        result?.pagination?.page &&
        result.pagination.page - 1 !== paginaAtual
      ) {
        setPaginaAtual(result.pagination.page - 1);
      }
    })();
  }, [carregarTasks, paginaAtual, selectedStatus, selectedWhereId]);

  const abrirLeituraDescricao = (task) => {
    setLeituraDescricao({
      open: true,
      texto: String(task?.descricao || "").trim(),
      task: task || null,
    });
  };

  const handleSelecionarStatus = (status) => {
    if (Number(selectedStatus) === Number(status)) {
      return;
    }

    setMessage(null);
    setSelectedStatus(Number(status));
    setSelectedWhereId(null);
    setTasks([]);
    setPagination(paginacaoInicial);
    setPaginaAtual(0);
  };

  const handleSelecionarOnde = (ondeId) => {
    if (Number(selectedWhereId) === Number(ondeId)) {
      return;
    }

    setMessage(null);
    setSelectedWhereId(Number(ondeId));
    setPaginaAtual(0);
  };

  const handleVoltarResumo = () => {
    setMessage(null);
    setSelectedStatus(null);
    setSelectedWhereId(null);
    setTasks([]);
    setPagination(paginacaoInicial);
    setPaginaAtual(0);
  };

  const handleCadastrar = async () => {
    if (loadingCadastro) return;

    if (!cadastro.ondeId) {
      setMessage({ tipo: "error", texto: "Selecione um Onde." });
      return;
    }

    if (!String(cadastro.descricao || "").trim()) {
      setMessage({ tipo: "error", texto: "Descricao e obrigatoria." });
      return;
    }

    setLoadingCadastro(true);
    setMessage(null);

    try {
      const urlAnexos = [];

      for (const arquivo of cadastro.arquivos) {
        const upload = await uploadAttachment(arquivo);
        if (!upload?.success || !upload?.url) {
          throw new Error(
            upload?.error || `Falha ao enviar o anexo ${arquivo.name}.`,
          );
        }

        urlAnexos.push(upload.url);
      }

      await requestApi("/api/task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          onde_id: Number(cadastro.ondeId),
          descricao: cadastro.descricao,
          quem: cadastro.quem,
          url_anexo: urlAnexos[0] || null,
          url_anexos: urlAnexos,
        }),
      });

      setMessage({
        tipo: "success",
        texto: "Task cadastrada com sucesso.",
      });
      setCadastro((prev) => ({
        ...estadoInicialCadastro,
        ondeId: prev.ondeId || String(formWhereOptions[0]?.id || ""),
      }));
      setDrawerOpen(false);
      await refreshCurrentView({
        forcePage:
          Number(selectedStatus) === 1 &&
          Number(selectedWhereId) === Number(cadastro.ondeId)
            ? 1
            : paginaAtual + 1,
      });
    } catch (requestError) {
      setMessage({
        tipo: "error",
        texto: requestError.message || "Erro ao cadastrar task.",
      });
    } finally {
      setLoadingCadastro(false);
    }
  };

  const handleAtualizarTask = async () => {
    if (loadingEdicao || !edicao.id) return;

    if (!String(edicao.parecer || "").trim()) {
      setMessage({
        tipo: "error",
        texto: "Informe o parecer tecnico para atualizar a task.",
      });
      return;
    }

    setLoadingEdicao(true);
    setMessage(null);

    try {
      await requestApi("/api/task", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: edicao.id,
          status: Number(edicao.status),
          parecer: edicao.parecer,
          git_commit: edicao.gitCommit || null,
        }),
      });

      setMessage({
        tipo: "success",
        texto: "Task atualizada com sucesso.",
      });
      setEdicao(estadoInicialEdicao);
      await refreshCurrentView();
    } catch (requestError) {
      setMessage({
        tipo: "error",
        texto: requestError.message || "Erro ao atualizar task.",
      });
    } finally {
      setLoadingEdicao(false);
    }
  };

  const handleAtualizarDadosTask = async () => {
    if (loadingEdicaoDados || !edicaoDados.id) return;

    if (!edicaoDados.ondeId) {
      setMessage({
        tipo: "error",
        texto: "Selecione um Onde para a task.",
      });
      return;
    }

    if (!String(edicaoDados.descricao || "").trim()) {
      setMessage({
        tipo: "error",
        texto: "Descricao e obrigatoria.",
      });
      return;
    }

    setLoadingEdicaoDados(true);
    setMessage(null);

    try {
      await requestApi("/api/task", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: edicaoDados.id,
          onde_id: Number(edicaoDados.ondeId),
          descricao: edicaoDados.descricao,
          quem: edicaoDados.quem || null,
        }),
      });

      setMessage({
        tipo: "success",
        texto: "Dados da task atualizados com sucesso.",
      });
      setEdicaoDados(estadoInicialEdicaoDados);
      await refreshCurrentView();
    } catch (requestError) {
      setMessage({
        tipo: "error",
        texto: requestError.message || "Erro ao atualizar dados da task.",
      });
    } finally {
      setLoadingEdicaoDados(false);
    }
  };

  const handleCopiarPrompt = async (task) => {
    try {
      await copiarTexto(buildTaskPrompt(task));
      setMessage({
        tipo: "success",
        texto: `Prompt da task #${task.id} copiado.`,
      });
    } catch (requestError) {
      setMessage({
        tipo: "error",
        texto: requestError.message || "Nao foi possivel copiar o prompt.",
      });
    }
  };

  return (
    <>
      <Stack spacing={2.5}>
        <Paper
          variant="outlined"
          sx={(theme) => ({
            p: { xs: 2, md: 3 },
            borderRadius: 3,
            borderColor: alpha(theme.palette.success.main, 0.2),
            background:
              "linear-gradient(180deg, rgba(250,252,245,0.98) 0%, rgba(255,255,255,0.98) 100%)",
          })}
        >
          <Stack spacing={2}>
            <Stack
              direction={{ xs: "column", lg: "row" }}
              spacing={2}
              justifyContent="space-between"
              alignItems={{ xs: "stretch", lg: "center" }}
            >
              <Box>
                <Typography
                  variant="overline"
                  sx={{ color: "success.dark", letterSpacing: "0.08em" }}
                >
                  Painel inicial
                </Typography>
                <Typography variant="h5" fontWeight={700}>
                  Resumo por status
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 0.5 }}
                >
                  Selecione um status para abrir o segundo nivel por Onde e
                  listar apenas o recorte desejado.
                </Typography>
              </Box>

              <Stack
                direction={{ xs: "column", lg: "row" }}
                spacing={1}
                alignItems={{ xs: "stretch", lg: "center" }}
              >
                <Stack
                  direction="row"
                  spacing={1}
                  flexWrap="wrap"
                  useFlexGap
                  justifyContent={{ xs: "flex-start", lg: "flex-end" }}
                >
                  <Chip
                    label={`Total geral: ${totalGeral}`}
                    variant="outlined"
                  />
                  {selectedStatusConfig ? (
                    <Chip
                      label={`Status: ${selectedStatusConfig.label} (${totalStatusSelecionado})`}
                      sx={(theme) => {
                        const tokens = getStatusVisualTokens(
                          theme,
                          selectedStatusConfig.color,
                        );

                        return {
                          borderColor: tokens.palette.main,
                          backgroundColor: tokens.chipBackground,
                          color: tokens.accentText,
                          fontWeight: 600,
                        };
                      }}
                    />
                  ) : null}
                  {selectedWhereSummary ? (
                    <Chip
                      label={`Onde: ${selectedWhereSummary.onde_nome}`}
                      variant="outlined"
                    />
                  ) : null}
                </Stack>

                <Button
                  variant="contained"
                  startIcon={<PostAddIcon fontSize="small" />}
                  onClick={() => setDrawerOpen(true)}
                  sx={{
                    alignSelf: { xs: "flex-start", lg: "auto" },
                    whiteSpace: "nowrap",
                  }}
                >
                  Nova task
                </Button>
              </Stack>
            </Stack>

            {loadingWhereOptions && !whereOptions.length ? (
              <Typography variant="body2" color="text.secondary">
                Carregando opcoes de Onde...
              </Typography>
            ) : null}

            {!loadingWhereOptions && !formWhereOptions.length ? (
              <Alert severity="warning">
                Nenhum Onde disponivel para novas tasks. Cadastre pelo admin
                antes de abrir demandas.
              </Alert>
            ) : null}

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  md: "repeat(3, minmax(0, 1fr))",
                },
                gap: 1.5,
              }}
            >
              {STATUS_OPTIONS.map((option) => {
                const item = statusSummary.find(
                  (statusItem) =>
                    Number(statusItem.status) === Number(option.value),
                );
                const total = Number(item?.total) || 0;
                const ativo = Number(selectedStatus) === Number(option.value);
                const StatusIcon =
                  STATUS_ICON_BY_ID[option.value] || PendingActionsRoundedIcon;

                return (
                  <Button
                    key={option.value}
                    onClick={() => handleSelecionarStatus(option.value)}
                    disabled={loadingStatusSummary}
                    sx={(theme) => {
                      const tokens = getStatusVisualTokens(theme, option.color);
                      const palette = tokens.palette;

                      return {
                        p: 0,
                        width: "100%",
                        minHeight: 122,
                        borderRadius: 3,
                        border: "1px solid",
                        borderColor: ativo
                          ? palette.main
                          : alpha(palette.main, 0.28),
                        backgroundColor: ativo
                          ? alpha(palette.main, 0.12)
                          : theme.palette.common.white,
                        boxShadow: ativo
                          ? `0 14px 30px ${alpha(palette.main, 0.2)}`
                          : "0 10px 22px rgba(15, 23, 42, 0.04)",
                        justifyContent: "flex-start",
                        textAlign: "left",
                        textTransform: "none",
                      };
                    }}
                  >
                    <Stack
                      direction="row"
                      spacing={2}
                      alignItems="center"
                      sx={{ width: "100%", p: 2.25 }}
                    >
                      <Box
                        sx={(theme) => {
                          const tokens = getStatusVisualTokens(
                            theme,
                            option.color,
                          );

                          return {
                            width: 52,
                            height: 52,
                            borderRadius: 2.5,
                            display: "grid",
                            placeItems: "center",
                            flexShrink: 0,
                            backgroundColor: ativo
                              ? tokens.iconBackgroundActive
                              : tokens.iconBackground,
                            color: tokens.accentText,
                          };
                        }}
                      >
                        <StatusIcon />
                      </Box>

                      <Stack spacing={0.35} alignItems="flex-start" flex={1}>
                        <Typography
                          variant="overline"
                          sx={{ color: "text.secondary", lineHeight: 1.2 }}
                        >
                          Status
                        </Typography>
                        <Typography variant="h6" color="text.primary">
                          {option.label}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {total} {total === 1 ? "task" : "tasks"}
                        </Typography>
                      </Stack>

                      <Chip
                        label={ativo ? "Ativo" : "Abrir"}
                        size="small"
                        variant="outlined"
                        sx={(theme) => {
                          const tokens = getStatusVisualTokens(
                            theme,
                            option.color,
                          );

                          return {
                            alignSelf: "flex-start",
                            borderColor: ativo
                              ? "transparent"
                              : tokens.palette.main,
                            backgroundColor: ativo
                              ? tokens.chipBackground
                              : theme.palette.common.white,
                            color: tokens.accentText,
                            fontWeight: 600,
                          };
                        }}
                      />
                    </Stack>
                  </Button>
                );
              })}
            </Box>

            {loadingStatusSummary ? (
              <Stack direction="row" spacing={1} alignItems="center">
                <CircularProgress size={18} />
                <Typography variant="body2" color="text.secondary">
                  Carregando resumo por status...
                </Typography>
              </Stack>
            ) : null}
          </Stack>
        </Paper>

        {selectedStatusConfig ? (
          <Paper
            variant="outlined"
            sx={(theme) => ({
              p: { xs: 2, md: 3 },
              borderRadius: 3,
              borderColor: alpha(
                (
                  theme.palette[selectedStatusConfig.color] ||
                  theme.palette.primary
                ).main,
                0.22,
              ),
            })}
          >
            <Stack spacing={2}>
              <Stack
                direction={{ xs: "column", lg: "row" }}
                spacing={2}
                justifyContent="space-between"
                alignItems={{ xs: "stretch", lg: "center" }}
              >
                <Typography variant="h6" fontWeight={700}>
                  Onde do status {selectedStatusConfig.label}
                </Typography>

                <Button
                  variant="outlined"
                  onClick={handleVoltarResumo}
                  startIcon={<ArrowBackRoundedIcon />}
                  sx={{ alignSelf: { xs: "flex-start", lg: "center" } }}
                >
                  Voltar para o resumo
                </Button>
              </Stack>

              {loadingWhereSummary ? (
                <Stack direction="row" spacing={1} alignItems="center">
                  <CircularProgress size={18} />
                  <Typography variant="body2" color="text.secondary">
                    Carregando origens deste status...
                  </Typography>
                </Stack>
              ) : whereSummary.length ? (
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "1fr",
                      sm: "repeat(2, minmax(0, 1fr))",
                      xl: "repeat(3, minmax(0, 1fr))",
                    },
                    gap: 1.5,
                  }}
                >
                  {whereSummary.map((item) => {
                    const ativo =
                      Number(item.onde_id) === Number(selectedWhereId);
                    const OndeIcon = getOndeIcon(item.onde_nome);

                    return (
                      <Button
                        key={item.onde_id}
                        onClick={() => handleSelecionarOnde(item.onde_id)}
                        sx={(theme) => {
                          const tokens = getStatusVisualTokens(
                            theme,
                            selectedStatusConfig.color,
                          );
                          const palette = tokens.palette;

                          return {
                            p: 0,
                            width: "100%",
                            minHeight: 108,
                            borderRadius: 3,
                            border: "1px solid",
                            borderColor: ativo
                              ? palette.main
                              : alpha(palette.main, 0.25),
                            backgroundColor: ativo
                              ? alpha(palette.main, 0.12)
                              : theme.palette.common.white,
                            boxShadow: ativo
                              ? `0 14px 30px ${alpha(palette.main, 0.18)}`
                              : "0 10px 22px rgba(15, 23, 42, 0.04)",
                            justifyContent: "flex-start",
                            textAlign: "left",
                            textTransform: "none",
                          };
                        }}
                      >
                        <Stack
                          direction="row"
                          spacing={1.5}
                          alignItems="flex-start"
                          sx={{ width: "100%", p: 2 }}
                        >
                          <Box
                            sx={(theme) => {
                              const tokens = getStatusVisualTokens(
                                theme,
                                selectedStatusConfig.color,
                              );

                              return {
                                width: 44,
                                height: 44,
                                borderRadius: 2,
                                display: "grid",
                                placeItems: "center",
                                flexShrink: 0,
                                backgroundColor: ativo
                                  ? tokens.iconBackgroundActive
                                  : tokens.iconBackground,
                                color: tokens.accentText,
                              };
                            }}
                          >
                            <OndeIcon fontSize="small" />
                          </Box>

                          <Stack spacing={1} alignItems="flex-start" flex={1}>
                            <Typography
                              variant="body2"
                              color="text.primary"
                              fontWeight={600}
                              sx={{
                                lineHeight: 1.45,
                                display: "-webkit-box",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                WebkitBoxOrient: "vertical",
                                WebkitLineClamp: 2,
                              }}
                            >
                              {item.onde_nome}
                            </Typography>

                            <Stack
                              direction="row"
                              spacing={1}
                              alignItems="center"
                              flexWrap="wrap"
                              useFlexGap
                            >
                              <Chip
                                label={`${item.total} ${
                                  item.total === 1 ? "task" : "tasks"
                                }`}
                                size="small"
                                variant="outlined"
                                sx={(theme) => {
                                  const tokens = getStatusVisualTokens(
                                    theme,
                                    selectedStatusConfig.color,
                                  );

                                  return {
                                    borderColor: ativo
                                      ? "transparent"
                                      : tokens.palette.main,
                                    backgroundColor: ativo
                                      ? tokens.chipBackground
                                      : theme.palette.common.white,
                                    color: tokens.accentText,
                                    fontWeight: 600,
                                  };
                                }}
                              />
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                {ativo ? "Origem selecionada" : "Abrir lista"}
                              </Typography>
                            </Stack>
                          </Stack>
                        </Stack>
                      </Button>
                    );
                  })}
                </Box>
              ) : (
                <Alert severity="info">
                  Nenhuma task encontrada para este status.
                </Alert>
              )}
            </Stack>
          </Paper>
        ) : null}

        {message ? (
          <Alert severity={message.tipo}>{message.texto}</Alert>
        ) : null}
        {error ? <Alert severity="error">{error}</Alert> : null}

        {exibirTabela ? (
          <>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
              <Stack
                direction={{ xs: "column", md: "row" }}
                spacing={2}
                justifyContent="space-between"
                alignItems={{ xs: "stretch", md: "center" }}
              >
                <Box>
                  <Typography variant="h6" fontWeight={700}>
                    {selectedStatusConfig?.label || "Status"} em{" "}
                    {selectedWhereSummary?.onde_nome}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 0.5 }}
                  >
                    {loadingList
                      ? "Carregando tasks do recorte selecionado..."
                      : pagination.total_items > 0
                        ? `Exibindo ${exibindoInicio}-${exibindoFim} de ${pagination.total_items} tasks.`
                        : "Nenhuma task encontrada neste recorte."}
                  </Typography>
                </Box>

                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <Chip
                    label={`Pagina: ${Number(pagination.page) || 1} / ${Math.max(
                      Number(pagination.total_pages) || 0,
                      1,
                    )}`}
                    variant="outlined"
                  />
                  <Chip label="50 por pagina" variant="outlined" />
                  <Button
                    variant="outlined"
                    onClick={() =>
                      refreshCurrentView({
                        forcePage: Number(pagination.page) || 1,
                      })
                    }
                    disabled={loadingList}
                  >
                    Atualizar
                  </Button>
                </Stack>
              </Stack>
            </Paper>

            <TableContainer component={Paper} variant="outlined">
              <Table size="small" sx={{ minWidth: isAdminMode ? 1240 : 980 }}>
                <TableHead>
                  <TableRow>
                    <TableCell width={70}>ID</TableCell>
                    <TableCell width={220}>Onde</TableCell>
                    <TableCell sx={{ minWidth: 340 }}>Descricao</TableCell>
                    <TableCell width={160}>Quem</TableCell>
                    <TableCell width={140}>Anexo</TableCell>
                    <TableCell width={130}>Status</TableCell>
                    {isAdminMode ? (
                      <TableCell width={180}>Git commit</TableCell>
                    ) : null}
                    <TableCell width={300}>Parecer tecnico</TableCell>
                    {isAdminMode ? (
                      <TableCell width={150}>Acoes</TableCell>
                    ) : null}
                    {isAdminMode ? (
                      <TableCell width={120}>Prompt</TableCell>
                    ) : null}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loadingList ? (
                    <TableRow>
                      <TableCell colSpan={isAdminMode ? 10 : 7}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <CircularProgress size={18} />
                          <Typography variant="body2">
                            Carregando tasks...
                          </Typography>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ) : null}

                  {!loadingList && pagination.total_items === 0 ? (
                    <TableRow>
                      <TableCell colSpan={isAdminMode ? 10 : 7}>
                        <Typography variant="body2" color="text.secondary">
                          Nenhuma task encontrada para este status e este Onde.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : null}

                  {!loadingList
                    ? tasks.map((task) => {
                        const descricaoCompleta = String(
                          task.descricao || "",
                        ).trim();
                        const anexos = getTaskAttachmentUrls(task);

                        return (
                          <TableRow key={task.id} hover>
                            <TableCell>{task.id}</TableCell>
                            <TableCell>{task.onde_nome || "-"}</TableCell>
                            <TableCell>
                              <Stack
                                direction="row"
                                spacing={0.5}
                                alignItems="center"
                              >
                                <Tooltip title="Ver descricao completa">
                                  <span>
                                    <IconButton
                                      size="small"
                                      onClick={() =>
                                        abrirLeituraDescricao(task)
                                      }
                                      disabled={!descricaoCompleta}
                                    >
                                      <VisibilityIcon fontSize="small" />
                                    </IconButton>
                                  </span>
                                </Tooltip>
                                <Typography variant="body2">
                                  {descricaoCompleta
                                    ? truncarDescricao(descricaoCompleta)
                                    : "-"}
                                </Typography>
                              </Stack>
                            </TableCell>
                            <TableCell>{task.quem || "-"}</TableCell>
                            <TableCell>
                              {anexos.length ? (
                                <Stack spacing={0.5}>
                                  {anexos.map((url, index) => (
                                    <Link
                                      key={`${task.id}-${url}`}
                                      href={url}
                                      target="_blank"
                                      rel="noreferrer"
                                      underline="hover"
                                    >
                                      {anexos.length === 1
                                        ? "Ver anexo"
                                        : `Anexo ${index + 1}`}
                                    </Link>
                                  ))}
                                </Stack>
                              ) : (
                                "-"
                              )}
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={
                                  STATUS_LABEL_BY_ID[Number(task.status)] ||
                                  "Indefinido"
                                }
                                color={
                                  STATUS_COLOR_BY_ID[Number(task.status)] ||
                                  "default"
                                }
                                size="small"
                              />
                            </TableCell>
                            {isAdminMode ? (
                              <TableCell>{task.git_commit || "-"}</TableCell>
                            ) : null}
                            <TableCell>{task.parecer || "-"}</TableCell>
                            {isAdminMode ? (
                              <TableCell>
                                <Button
                                  variant="outlined"
                                  size="small"
                                  startIcon={<EditNoteIcon />}
                                  onClick={() =>
                                    setEdicao({
                                      open: true,
                                      id: Number(task.id),
                                      status: Number(task.status) || 1,
                                      parecer: task.parecer || "",
                                      gitCommit: task.git_commit || "",
                                    })
                                  }
                                >
                                  Atualizar
                                </Button>
                              </TableCell>
                            ) : null}
                            {isAdminMode ? (
                              <TableCell>
                                <Button
                                  variant="outlined"
                                  size="small"
                                  startIcon={<CopyAllRoundedIcon />}
                                  onClick={() => handleCopiarPrompt(task)}
                                >
                                  Copy
                                </Button>
                              </TableCell>
                            ) : null}
                          </TableRow>
                        );
                      })
                    : null}
                </TableBody>
              </Table>
            </TableContainer>

            <Paper variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
              <Stack
                direction={{ xs: "column", md: "row" }}
                spacing={2}
                justifyContent="space-between"
                alignItems={{ xs: "stretch", md: "center" }}
              >
                <Typography variant="body2" color="text.secondary">
                  {pagination.total_items > 0
                    ? `Mostrando ${exibindoInicio}-${exibindoFim} de ${pagination.total_items} tasks, com 50 itens por pagina.`
                    : "A paginacao sera exibida conforme houver tasks neste recorte."}
                </Typography>

                <Pagination
                  page={Math.max(Number(pagination.page) || 1, 1)}
                  count={Math.max(Number(pagination.total_pages) || 0, 1)}
                  color="primary"
                  shape="rounded"
                  showFirstButton
                  showLastButton
                  disabled={
                    loadingList || (Number(pagination.total_pages) || 0) <= 1
                  }
                  onChange={(_, page) => setPaginaAtual(page - 1)}
                />
              </Stack>
            </Paper>
          </>
        ) : selectedStatusConfig ? (
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
            <Typography variant="body2" color="text.secondary">
              Escolha um Onde acima para listar as tasks deste status.
            </Typography>
          </Paper>
        ) : null}
      </Stack>

      <Drawer
        anchor="right"
        open={leituraDescricao.open}
        onClose={() => setLeituraDescricao(estadoInicialLeituraDescricao)}
        PaperProps={{
          sx: {
            width: { xs: "100%", md: "28vw" },
            minWidth: { md: 360 },
            p: 2.5,
          },
        }}
      >
        <Stack spacing={2} sx={{ height: "100%" }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography variant="h6" fontWeight={700}>
              Descricao completa
            </Typography>
            <IconButton
              onClick={() => setLeituraDescricao(estadoInicialLeituraDescricao)}
            >
              <CloseIcon />
            </IconButton>
          </Stack>

          {isAdminMode ? (
            <Button
              variant="outlined"
              startIcon={<EditNoteIcon />}
              onClick={() => {
                if (!leituraDescricao.task) return;

                setEdicaoDados({
                  open: true,
                  id: Number(leituraDescricao.task.id),
                  ondeId: String(leituraDescricao.task.onde_id || ""),
                  quem: String(leituraDescricao.task.quem || ""),
                  descricao: String(leituraDescricao.task.descricao || ""),
                });
              }}
            >
              Editar task
            </Button>
          ) : null}

          <Paper variant="outlined" sx={{ p: 2, flex: 1, overflowY: "auto" }}>
            <Typography
              variant="body2"
              sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}
            >
              {leituraDescricao.texto || "Sem descricao informada."}
            </Typography>
          </Paper>
        </Stack>
      </Drawer>

      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => (!loadingCadastro ? setDrawerOpen(false) : null)}
        PaperProps={{
          sx: {
            width: { xs: "100%", md: "26vw" },
            minWidth: { md: 340 },
            p: 2.5,
          },
        }}
      >
        <Stack spacing={2}>
          <Typography variant="h6" fontWeight={700}>
            Nova task
          </Typography>

          <FormControl fullWidth size="small">
            <InputLabel id="onde-label">Onde</InputLabel>
            <Select
              labelId="onde-label"
              label="Onde"
              value={cadastro.ondeId}
              onChange={(event) =>
                setCadastro((prev) => ({ ...prev, ondeId: event.target.value }))
              }
            >
              {formWhereOptions.map((option) => (
                <MenuItem key={option.id} value={String(option.id)}>
                  {option.nome}
                  {!option.ativo ? " (inativo)" : ""}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label="Quem abriu? (opcional)"
            size="small"
            value={cadastro.quem}
            onChange={(event) =>
              setCadastro((prev) => ({ ...prev, quem: event.target.value }))
            }
            fullWidth
          />

          <TextField
            label="Descricao"
            multiline
            minRows={6}
            value={cadastro.descricao}
            onChange={(event) =>
              setCadastro((prev) => ({
                ...prev,
                descricao: event.target.value,
              }))
            }
            fullWidth
            required
          />

          <Button variant="outlined" component="label">
            Selecionar anexos (imagens)
            <input
              type="file"
              hidden
              multiple
              accept="image/*"
              onChange={(event) => {
                const arquivos = Array.from(event.target.files || []);
                setCadastro((prev) => ({ ...prev, arquivos }));
                event.target.value = "";
              }}
            />
          </Button>

          {cadastro.arquivos.length ? (
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {cadastro.arquivos.map((arquivo) => (
                <Chip
                  key={`${arquivo.name}-${arquivo.lastModified}-${arquivo.size}`}
                  label={`${arquivo.name} (${formatarTamanhoArquivo(
                    arquivo.size,
                  )})`}
                  onDelete={() =>
                    setCadastro((prev) => ({
                      ...prev,
                      arquivos: prev.arquivos.filter(
                        (item) =>
                          !(
                            item.name === arquivo.name &&
                            item.lastModified === arquivo.lastModified &&
                            item.size === arquivo.size
                          ),
                      ),
                    }))
                  }
                />
              ))}
            </Stack>
          ) : null}

          <Button
            variant="contained"
            onClick={handleCadastrar}
            disabled={loadingCadastro || !formWhereOptions.length}
          >
            {loadingCadastro ? "Cadastrando..." : "Cadastrar"}
          </Button>
        </Stack>
      </Drawer>

      <Dialog
        open={edicao.open}
        onClose={() => (!loadingEdicao ? setEdicao(estadoInicialEdicao) : null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Atualizar status e parecer tecnico</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <FormControl fullWidth size="small">
              <InputLabel id="status-label">Status</InputLabel>
              <Select
                labelId="status-label"
                label="Status"
                value={edicao.status}
                onChange={(event) =>
                  setEdicao((prev) => ({
                    ...prev,
                    status: Number(event.target.value),
                  }))
                }
              >
                {STATUS_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Git commit (opcional)"
              size="small"
              fullWidth
              value={edicao.gitCommit}
              onChange={(event) =>
                setEdicao((prev) => ({
                  ...prev,
                  gitCommit: event.target.value,
                }))
              }
            />

            <TextField
              label="Parecer tecnico"
              multiline
              minRows={5}
              fullWidth
              value={edicao.parecer}
              onChange={(event) =>
                setEdicao((prev) => ({ ...prev, parecer: event.target.value }))
              }
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setEdicao(estadoInicialEdicao)}
            disabled={loadingEdicao}
          >
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={handleAtualizarTask}
            disabled={loadingEdicao}
          >
            {loadingEdicao ? "Salvando..." : "Salvar"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={edicaoDados.open}
        onClose={() =>
          !loadingEdicaoDados ? setEdicaoDados(estadoInicialEdicaoDados) : null
        }
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Editar dados da task</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <FormControl fullWidth size="small">
              <InputLabel id="editar-onde-label">Onde</InputLabel>
              <Select
                labelId="editar-onde-label"
                label="Onde"
                value={edicaoDados.ondeId}
                onChange={(event) =>
                  setEdicaoDados((prev) => ({
                    ...prev,
                    ondeId: event.target.value,
                  }))
                }
              >
                {whereOptions.map((option) => (
                  <MenuItem key={option.id} value={String(option.id)}>
                    {option.nome}
                    {!option.ativo ? " (inativo)" : ""}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Quem"
              size="small"
              fullWidth
              value={edicaoDados.quem}
              onChange={(event) =>
                setEdicaoDados((prev) => ({
                  ...prev,
                  quem: event.target.value,
                }))
              }
            />

            <TextField
              label="Descricao"
              multiline
              minRows={6}
              fullWidth
              value={edicaoDados.descricao}
              onChange={(event) =>
                setEdicaoDados((prev) => ({
                  ...prev,
                  descricao: event.target.value,
                }))
              }
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setEdicaoDados(estadoInicialEdicaoDados)}
            disabled={loadingEdicaoDados}
          >
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={handleAtualizarDadosTask}
            disabled={loadingEdicaoDados}
          >
            {loadingEdicaoDados ? "Salvando..." : "Salvar dados"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
