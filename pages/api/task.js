import { requireAdminSession } from "../../lib/server/adminSession.js";
import {
  createHttpError,
  createTask,
  listOndeSummary,
  listStatusSummary,
  listTasksByStatusOnde,
  normalizeStatus,
  parseId,
  updateTaskData,
  updateTaskStatus,
} from "../../lib/server/taskData.js";

function normalizePayload(req) {
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      throw createHttpError("Body JSON invalido.", 400);
    }
  }

  return req.body && typeof req.body === "object" ? req.body : {};
}

function hasQueryValue(value) {
  if (Array.isArray(value)) {
    return value.some((item) => hasQueryValue(item));
  }

  return value !== undefined && value !== null && String(value).trim() !== "";
}

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const status = normalizeStatus(req.query?.status);
      const hasStatusQuery = hasQueryValue(req.query?.status);
      const hasOndeQuery = hasQueryValue(req.query?.ondeId);

      if (hasStatusQuery && !status) {
        throw createHttpError(
          "Campo status invalido. Valores permitidos: 1, 2 ou 3.",
          400,
        );
      }

      if (!status && hasOndeQuery) {
        throw createHttpError(
          "Informe um status valido para filtrar por Onde.",
          400,
        );
      }

      if (status && !hasOndeQuery) {
        const summaryByOnde = await listOndeSummary(status);
        return res.status(200).json({
          success: true,
          mode: "onde_summary",
          ...summaryByOnde,
        });
      }

      if (status && hasOndeQuery) {
        const ondeId = parseId(req.query?.ondeId, "ondeId");
        const tasksByOnde = await listTasksByStatusOnde({
          status,
          ondeId,
          page: req.query?.page,
          pageSize: req.query?.pageSize,
        });

        return res.status(200).json({
          success: true,
          mode: "tasks",
          ...tasksByOnde,
        });
      }

      const summaryByStatus = await listStatusSummary();
      return res.status(200).json({
        success: true,
        mode: "status_summary",
        ...summaryByStatus,
      });
    }

    if (req.method === "POST") {
      const payload = normalizePayload(req);
      const task = await createTask(payload);
      return res.status(201).json({ success: true, task });
    }

    if (req.method === "PUT") {
      if (!requireAdminSession(req, res)) {
        return;
      }

      const payload = normalizePayload(req);
      const task = await updateTaskStatus(payload);
      return res.status(200).json({ success: true, task });
    }

    if (req.method === "PATCH") {
      if (!requireAdminSession(req, res)) {
        return;
      }

      const payload = normalizePayload(req);
      const task = await updateTaskData(payload);
      return res.status(200).json({ success: true, task });
    }

    return res.status(405).json({
      success: false,
      error: "Metodo nao permitido. Use GET, POST, PUT ou PATCH.",
    });
  } catch (error) {
    console.error("[/api/task] erro:", error);
    const statusCode =
      Number(error?.statusCode) ||
      (error?.code === "23503" ? 400 : error?.code === "23505" ? 409 : 500);

    return res.status(statusCode).json({
      success: false,
      error:
        error?.code === "23503"
          ? "Origem/Onde invalida para esta task."
          : error?.code === "23505"
            ? "Ja existe um registro com estes dados."
            : statusCode >= 500
              ? "Erro interno ao processar tasks."
              : error.message || "Erro na requisicao.",
    });
  }
}
