import {
  requireAdminSession,
  isAdminAuthenticatedRequest,
} from "../../lib/server/adminSession.js";
import {
  createHttpError,
  createOnde,
  deleteOnde,
  listOndes,
  updateOnde,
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

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const wantsAll = String(req.query?.all || "").trim() === "1";
      const includeInactive = wantsAll && isAdminAuthenticatedRequest(req);
      const ondes = await listOndes({ includeInactive });

      return res.status(200).json({ success: true, ondes });
    }

    if (req.method === "POST") {
      if (!requireAdminSession(req, res)) {
        return;
      }

      const payload = normalizePayload(req);
      const onde = await createOnde(payload);
      return res.status(201).json({ success: true, onde });
    }

    if (req.method === "PATCH") {
      if (!requireAdminSession(req, res)) {
        return;
      }

      const payload = normalizePayload(req);
      const onde = await updateOnde(payload);
      return res.status(200).json({ success: true, onde });
    }

    if (req.method === "DELETE") {
      if (!requireAdminSession(req, res)) {
        return;
      }

      const id = req.query?.id ?? req.body?.id;
      const deleted = await deleteOnde(id);
      return res.status(200).json({ success: true, deleted });
    }

    return res.status(405).json({
      success: false,
      error: "Metodo nao permitido. Use GET, POST, PATCH ou DELETE.",
    });
  } catch (error) {
    console.error("[/api/onde] erro:", error);
    const statusCode =
      Number(error?.statusCode) || (error?.code === "23505" ? 409 : 500);

    return res.status(statusCode).json({
      success: false,
      error:
        error?.code === "23505"
          ? "Ja existe um Onde com esse nome."
          : error?.code === "23503"
            ? "Nao foi possivel remover este Onde porque ele ja esta vinculado a tasks."
            : statusCode >= 500
              ? "Erro interno ao processar Onde."
              : error.message || "Erro na requisicao.",
    });
  }
}
