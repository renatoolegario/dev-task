import { query } from "../../infra/database/index.js";
import {
  MAX_ATTACHMENT_URLS,
  TASKS_PAGE_SIZE,
} from "../../utils/taskConstants.js";

const TASKS_TABLE = "public.dev_tasks";
const ONDES_TABLE = "public.dev_task_ondes";
const STATUS_VALIDOS = new Set([1, 2, 3]);
const STATUS_LABEL = {
  1: "pendente",
  2: "processando",
  3: "concluido",
};

export function createHttpError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export function normalizeText(
  value,
  { fieldName, required = false, maxLength = 10000 } = {},
) {
  const parsed = typeof value === "string" ? value.trim() : "";

  if (!parsed) {
    if (required) {
      throw createHttpError(`Campo ${fieldName} obrigatorio.`, 400);
    }

    return null;
  }

  if (parsed.length > maxLength) {
    throw createHttpError(
      `Campo ${fieldName} excede ${maxLength} caracteres.`,
      400,
    );
  }

  return parsed;
}

export function normalizeStatus(value) {
  const status = Number(value);

  if (!Number.isInteger(status) || !STATUS_VALIDOS.has(status)) {
    return null;
  }

  return status;
}

export function normalizePositiveInteger(
  value,
  { fieldName, min = 1, max = Number.MAX_SAFE_INTEGER, fallback = min } = {},
) {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed)) {
    throw createHttpError(`Campo ${fieldName} invalido.`, 400);
  }

  if (parsed < min) {
    return min;
  }

  if (parsed > max) {
    return max;
  }

  return parsed;
}

export function parseId(value, fieldName = "id") {
  const id = Number(value);

  if (!Number.isInteger(id) || id <= 0) {
    throw createHttpError(`Campo ${fieldName} invalido.`, 400);
  }

  return id;
}

export function normalizeBoolean(value, fallback = true) {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return value === 1;
  }

  const parsed = String(value).trim().toLowerCase();

  if (["1", "true", "sim", "yes", "on"].includes(parsed)) {
    return true;
  }

  if (["0", "false", "nao", "não", "no", "off"].includes(parsed)) {
    return false;
  }

  return fallback;
}

export function normalizeTextArray(
  value,
  { fieldName, maxItems = MAX_ATTACHMENT_URLS, maxLength = 2048 } = {},
) {
  const source = Array.isArray(value)
    ? value
    : value === null || value === undefined
      ? []
      : [value];

  if (source.length > maxItems) {
    throw createHttpError(`Campo ${fieldName} excede ${maxItems} itens.`, 400);
  }

  const unique = new Set();
  const normalized = [];

  source.forEach((item) => {
    const parsed = normalizeText(item, {
      fieldName,
      required: false,
      maxLength,
    });

    if (!parsed || unique.has(parsed)) {
      return;
    }

    unique.add(parsed);
    normalized.push(parsed);
  });

  return normalized.length ? normalized : null;
}

export function normalizeDirectories(value) {
  const source = Array.isArray(value)
    ? value
    : String(value || "")
        .split(/\r?\n/)
        .map((item) => item.trim())
        .filter(Boolean);

  return (
    normalizeTextArray(source, {
      fieldName: "diretorios",
      maxItems: 20,
      maxLength: 255,
    }) || []
  );
}

export function normalizeAttachmentUrls(payload) {
  const legacyUrl = normalizeText(payload.url_anexo, {
    fieldName: "url_anexo",
    required: false,
    maxLength: 2048,
  });
  const attachmentUrls = normalizeTextArray(payload.url_anexos, {
    fieldName: "url_anexos",
    maxItems: MAX_ATTACHMENT_URLS,
    maxLength: 2048,
  });
  const merged = [];
  const unique = new Set();

  [legacyUrl, ...(attachmentUrls || [])].forEach((url) => {
    if (!url || unique.has(url)) {
      return;
    }

    unique.add(url);
    merged.push(url);
  });

  return {
    urlAnexo: merged[0] || null,
    urlAnexos: merged.length ? merged : null,
  };
}

function getAttachmentUrlsFromRow(row) {
  const unique = new Set();
  const merged = [];
  const rawArray = Array.isArray(row?.url_anexos) ? row.url_anexos : [];
  const legacyUrl =
    typeof row?.url_anexo === "string" && row.url_anexo.trim()
      ? row.url_anexo.trim()
      : null;

  [legacyUrl, ...rawArray].forEach((url) => {
    const normalized = typeof url === "string" ? url.trim() : "";

    if (!normalized || unique.has(normalized)) {
      return;
    }

    unique.add(normalized);
    merged.push(normalized);
  });

  return merged;
}

function serializeOnde(row) {
  return {
    id: Number(row.id),
    nome: row.nome,
    diretorios: Array.isArray(row.diretorios) ? row.diretorios : [],
    prompt_template: row.prompt_template || "",
    ativo: Boolean(row.ativo),
    created_at: row.created_at ? new Date(row.created_at).toISOString() : null,
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : null,
  };
}

function serializeTask(row) {
  const status = Number(row.status);
  const urlAnexos = getAttachmentUrlsFromRow(row);

  return {
    id: Number(row.id),
    descricao: row.descricao,
    quem: row.quem,
    onde_id: Number(row.onde_id),
    onde_nome: row.onde_nome,
    onde_diretorios: Array.isArray(row.onde_diretorios)
      ? row.onde_diretorios
      : [],
    onde_prompt_template: row.onde_prompt_template || "",
    url_anexo: urlAnexos[0] || null,
    url_anexos: urlAnexos,
    status,
    status_label: STATUS_LABEL[status] || "desconhecido",
    git_commit: row.git_commit,
    parecer: row.parecer,
    created_at: row.created_at ? new Date(row.created_at).toISOString() : null,
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : null,
  };
}

async function getOndeById(ondeId, { includeInactive = false } = {}) {
  const result = await query(
    `
      SELECT id, nome, diretorios, prompt_template, ativo, created_at, updated_at
      FROM ${ONDES_TABLE}
      WHERE id = $1
        AND ($2::boolean = true OR ativo = true)
      LIMIT 1;
    `,
    [ondeId, includeInactive],
  );

  if (!result.rowCount) {
    throw createHttpError("Origem/Onde nao encontrada.", 404);
  }

  return serializeOnde(result.rows[0]);
}

export async function listOndes({ includeInactive = false } = {}) {
  const result = await query(
    `
      SELECT id, nome, diretorios, prompt_template, ativo, created_at, updated_at
      FROM ${ONDES_TABLE}
      WHERE ($1::boolean = true OR ativo = true)
      ORDER BY ativo DESC, nome ASC;
    `,
    [includeInactive],
  );

  return result.rows.map(serializeOnde);
}

export async function createOnde(payload) {
  const nome = normalizeText(payload.nome, {
    fieldName: "nome",
    required: true,
    maxLength: 255,
  });
  const diretorios = normalizeDirectories(payload.diretorios);
  const promptTemplate = normalizeText(payload.prompt_template, {
    fieldName: "prompt_template",
    required: false,
    maxLength: 20000,
  });
  const ativo = normalizeBoolean(payload.ativo, true);

  const result = await query(
    `
      INSERT INTO ${ONDES_TABLE} (nome, diretorios, prompt_template, ativo)
      VALUES ($1, $2, $3, $4)
      RETURNING id, nome, diretorios, prompt_template, ativo, created_at, updated_at;
    `,
    [nome, diretorios, promptTemplate, ativo],
  );

  return serializeOnde(result.rows[0]);
}

export async function updateOnde(payload) {
  const id = parseId(payload.id);
  const nome = normalizeText(payload.nome, {
    fieldName: "nome",
    required: true,
    maxLength: 255,
  });
  const diretorios = normalizeDirectories(payload.diretorios);
  const promptTemplate = normalizeText(payload.prompt_template, {
    fieldName: "prompt_template",
    required: false,
    maxLength: 20000,
  });
  const ativo = normalizeBoolean(payload.ativo, true);

  const result = await query(
    `
      UPDATE ${ONDES_TABLE}
      SET
        nome = $1,
        diretorios = $2,
        prompt_template = $3,
        ativo = $4
      WHERE id = $5
      RETURNING id, nome, diretorios, prompt_template, ativo, created_at, updated_at;
    `,
    [nome, diretorios, promptTemplate, ativo, id],
  );

  if (!result.rowCount) {
    throw createHttpError("Origem/Onde nao encontrada.", 404);
  }

  return serializeOnde(result.rows[0]);
}

export async function deleteOnde(id) {
  const parsedId = parseId(id);
  const result = await query(
    `
      DELETE FROM ${ONDES_TABLE}
      WHERE id = $1
      RETURNING id;
    `,
    [parsedId],
  );

  if (!result.rowCount) {
    throw createHttpError("Origem/Onde nao encontrada.", 404);
  }

  return { id: Number(result.rows[0].id) };
}

export async function listStatusSummary() {
  const result = await query(`
    SELECT status, COUNT(*)::int AS total
    FROM ${TASKS_TABLE}
    GROUP BY status;
  `);

  const summary = [1, 2, 3].map((status) => ({
    status,
    status_label: STATUS_LABEL[status],
    total: 0,
  }));
  const summaryMap = new Map(summary.map((item) => [item.status, item]));

  result.rows.forEach((row) => {
    const status = Number(row.status);
    const target = summaryMap.get(status);

    if (target) {
      target.total = Number(row.total) || 0;
    }
  });

  return {
    summary,
    total: summary.reduce((acc, item) => acc + item.total, 0),
  };
}

export async function listOndeSummary(status) {
  const parsedStatus = normalizeStatus(status);

  if (!parsedStatus) {
    throw createHttpError(
      "Campo status invalido. Valores permitidos: 1, 2 ou 3.",
      400,
    );
  }

  const result = await query(
    `
      SELECT
        o.id AS onde_id,
        o.nome AS onde_nome,
        COUNT(*)::int AS total
      FROM ${TASKS_TABLE} t
      INNER JOIN ${ONDES_TABLE} o ON o.id = t.onde_id
      WHERE t.status = $1
      GROUP BY o.id, o.nome
      ORDER BY total DESC, o.nome ASC;
    `,
    [parsedStatus],
  );

  const groups = result.rows.map((row) => ({
    onde_id: Number(row.onde_id),
    onde_nome: row.onde_nome,
    total: Number(row.total) || 0,
  }));

  return {
    status: parsedStatus,
    status_label: STATUS_LABEL[parsedStatus],
    groups,
    total: groups.reduce((acc, item) => acc + item.total, 0),
  };
}

export async function listTasksByStatusOnde({
  status,
  ondeId,
  page,
  pageSize = TASKS_PAGE_SIZE,
}) {
  const parsedStatus = normalizeStatus(status);
  const parsedOndeId = parseId(ondeId, "ondeId");
  const parsedPage = normalizePositiveInteger(page, {
    fieldName: "page",
    fallback: 1,
  });
  const parsedPageSize = normalizePositiveInteger(pageSize, {
    fieldName: "pageSize",
    fallback: TASKS_PAGE_SIZE,
    max: TASKS_PAGE_SIZE,
  });

  const countResult = await query(
    `
      SELECT COUNT(*)::int AS total
      FROM ${TASKS_TABLE}
      WHERE status = $1 AND onde_id = $2;
    `,
    [parsedStatus, parsedOndeId],
  );

  const totalItems = Number(countResult.rows[0]?.total) || 0;
  const totalPages =
    totalItems > 0 ? Math.ceil(totalItems / parsedPageSize) : 0;
  const safePage = totalPages > 0 ? Math.min(parsedPage, totalPages) : 1;
  const offset = (safePage - 1) * parsedPageSize;

  const result = await query(
    `
      SELECT
        t.id,
        t.descricao,
        t.quem,
        t.onde_id,
        t.url_anexo,
        t.url_anexos,
        t.status,
        t.git_commit,
        t.parecer,
        t.created_at,
        t.updated_at,
        o.nome AS onde_nome,
        o.diretorios AS onde_diretorios,
        o.prompt_template AS onde_prompt_template
      FROM ${TASKS_TABLE} t
      INNER JOIN ${ONDES_TABLE} o ON o.id = t.onde_id
      WHERE t.status = $1 AND t.onde_id = $2
      ORDER BY t.id DESC
      LIMIT $3 OFFSET $4;
    `,
    [parsedStatus, parsedOndeId, parsedPageSize, offset],
  );

  const onde = await getOndeById(parsedOndeId, { includeInactive: true });

  return {
    status: parsedStatus,
    status_label: STATUS_LABEL[parsedStatus],
    onde_id: onde.id,
    onde_nome: onde.nome,
    tasks: result.rows.map(serializeTask),
    pagination: {
      page: safePage,
      page_size: parsedPageSize,
      total_items: totalItems,
      total_pages: totalPages,
      has_previous: totalPages > 0 && safePage > 1,
      has_next: totalPages > 0 && safePage < totalPages,
    },
  };
}

export async function createTask(payload) {
  const descricao = normalizeText(payload.descricao, {
    fieldName: "descricao",
    required: true,
    maxLength: 12000,
  });
  const quem = normalizeText(payload.quem, {
    fieldName: "quem",
    required: false,
    maxLength: 255,
  });
  const ondeId = parseId(payload.onde_id, "onde_id");
  const { urlAnexo, urlAnexos } = normalizeAttachmentUrls(payload);

  await getOndeById(ondeId, { includeInactive: false });

  const result = await query(
    `
      INSERT INTO ${TASKS_TABLE} (
        onde_id,
        descricao,
        quem,
        url_anexo,
        url_anexos,
        status,
        git_commit,
        parecer
      )
      VALUES ($1, $2, $3, $4, $5, 1, NULL, NULL)
      RETURNING
        id,
        descricao,
        quem,
        onde_id,
        url_anexo,
        url_anexos,
        status,
        git_commit,
        parecer,
        created_at,
        updated_at;
    `,
    [ondeId, descricao, quem, urlAnexo, urlAnexos],
  );

  const joined = await query(
    `
      SELECT
        t.id,
        t.descricao,
        t.quem,
        t.onde_id,
        t.url_anexo,
        t.url_anexos,
        t.status,
        t.git_commit,
        t.parecer,
        t.created_at,
        t.updated_at,
        o.nome AS onde_nome,
        o.diretorios AS onde_diretorios,
        o.prompt_template AS onde_prompt_template
      FROM ${TASKS_TABLE} t
      INNER JOIN ${ONDES_TABLE} o ON o.id = t.onde_id
      WHERE t.id = $1
      LIMIT 1;
    `,
    [result.rows[0].id],
  );

  return serializeTask(joined.rows[0]);
}

export async function updateTaskStatus(payload) {
  const id = parseId(payload.id);
  const status = normalizeStatus(payload.status);

  if (!status) {
    throw createHttpError(
      "Campo status invalido. Valores permitidos: 1, 2 ou 3.",
      400,
    );
  }

  const parecer = normalizeText(payload.parecer, {
    fieldName: "parecer",
    required: true,
    maxLength: 20000,
  });
  const gitCommit = normalizeText(payload.git_commit, {
    fieldName: "git_commit",
    required: false,
    maxLength: 120,
  });

  const result = await query(
    `
      UPDATE ${TASKS_TABLE}
      SET
        status = $1,
        parecer = $2,
        git_commit = $3
      WHERE id = $4
      RETURNING id;
    `,
    [status, parecer, gitCommit, id],
  );

  if (!result.rowCount) {
    throw createHttpError("Task nao encontrada.", 404);
  }

  const joined = await query(
    `
      SELECT
        t.id,
        t.descricao,
        t.quem,
        t.onde_id,
        t.url_anexo,
        t.url_anexos,
        t.status,
        t.git_commit,
        t.parecer,
        t.created_at,
        t.updated_at,
        o.nome AS onde_nome,
        o.diretorios AS onde_diretorios,
        o.prompt_template AS onde_prompt_template
      FROM ${TASKS_TABLE} t
      INNER JOIN ${ONDES_TABLE} o ON o.id = t.onde_id
      WHERE t.id = $1
      LIMIT 1;
    `,
    [id],
  );

  return serializeTask(joined.rows[0]);
}

export async function updateTaskData(payload) {
  const id = parseId(payload.id);
  const descricao = normalizeText(payload.descricao, {
    fieldName: "descricao",
    required: true,
    maxLength: 12000,
  });
  const quem = normalizeText(payload.quem, {
    fieldName: "quem",
    required: false,
    maxLength: 255,
  });
  const ondeId = parseId(payload.onde_id, "onde_id");

  await getOndeById(ondeId, { includeInactive: true });

  const result = await query(
    `
      UPDATE ${TASKS_TABLE}
      SET
        descricao = $1,
        quem = $2,
        onde_id = $3
      WHERE id = $4
      RETURNING id;
    `,
    [descricao, quem, ondeId, id],
  );

  if (!result.rowCount) {
    throw createHttpError("Task nao encontrada.", 404);
  }

  const joined = await query(
    `
      SELECT
        t.id,
        t.descricao,
        t.quem,
        t.onde_id,
        t.url_anexo,
        t.url_anexos,
        t.status,
        t.git_commit,
        t.parecer,
        t.created_at,
        t.updated_at,
        o.nome AS onde_nome,
        o.diretorios AS onde_diretorios,
        o.prompt_template AS onde_prompt_template
      FROM ${TASKS_TABLE} t
      INNER JOIN ${ONDES_TABLE} o ON o.id = t.onde_id
      WHERE t.id = $1
      LIMIT 1;
    `,
    [id],
  );

  return serializeTask(joined.rows[0]);
}
