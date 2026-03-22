export const STATUS_OPTIONS = [
  { value: 1, label: "Pendente", color: "warning" },
  { value: 2, label: "Processando", color: "info" },
  { value: 3, label: "Concluido", color: "success" },
];

export const STATUS_LABEL_BY_ID = STATUS_OPTIONS.reduce((acc, item) => {
  acc[item.value] = item.label;
  return acc;
}, {});

export const STATUS_COLOR_BY_ID = STATUS_OPTIONS.reduce((acc, item) => {
  acc[item.value] = item.color;
  return acc;
}, {});

export const TASKS_PAGE_SIZE = 50;
export const LIMITE_DESCRICAO_TABELA = 30;
export const MAX_ATTACHMENT_URLS = 10;

export function normalizeOndeValue(value) {
  return String(value || "").trim();
}

export function uniqueTextArray(values) {
  const source = Array.isArray(values) ? values : [];
  const unique = new Set();
  const normalized = [];

  source.forEach((value) => {
    const parsed = String(value || "").trim();

    if (!parsed || unique.has(parsed)) {
      return;
    }

    unique.add(parsed);
    normalized.push(parsed);
  });

  return normalized;
}

export function splitLinesToArray(value) {
  return uniqueTextArray(
    String(value || "")
      .split(/\r?\n/)
      .map((item) => item.trim()),
  );
}

export function formatDirectoriesForTextarea(values) {
  return uniqueTextArray(values).join("\n");
}

export function truncarDescricao(texto, limite = LIMITE_DESCRICAO_TABELA) {
  const textoNormalizado = String(texto || "");

  if (textoNormalizado.length <= limite) {
    return textoNormalizado;
  }

  return `${textoNormalizado.slice(0, limite)}...`;
}

export function getTaskAttachmentUrls(task) {
  const unique = new Set();

  return [
    task?.url_anexo,
    ...(Array.isArray(task?.url_anexos) ? task.url_anexos : []),
  ]
    .map((url) => (typeof url === "string" ? url.trim() : ""))
    .filter((url) => {
      if (!url || unique.has(url)) {
        return false;
      }

      unique.add(url);
      return true;
    });
}

export function formatarTamanhoArquivo(size) {
  const valor = Number(size);

  if (!Number.isFinite(valor) || valor <= 0) {
    return "0 KB";
  }

  if (valor >= 1024 * 1024) {
    return `${(valor / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${Math.max(1, Math.round(valor / 1024))} KB`;
}
