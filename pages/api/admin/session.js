import {
  clearAdminSessionCookie,
  isAdminAuthenticatedRequest,
  setAdminSessionCookie,
  verifyAdminPassword,
} from "../../../lib/server/adminSession.js";
import {
  createHttpError,
  normalizeText,
} from "../../../lib/server/taskData.js";

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      return res.status(200).json({
        success: true,
        authenticated: isAdminAuthenticatedRequest(req),
      });
    }

    if (req.method === "POST") {
      const password = normalizeText(req.body?.password, {
        fieldName: "password",
        required: true,
        maxLength: 255,
      });

      if (!verifyAdminPassword(password)) {
        throw createHttpError("Senha administrativa invalida.", 401);
      }

      setAdminSessionCookie(res);

      return res.status(200).json({
        success: true,
        authenticated: true,
      });
    }

    if (req.method === "DELETE") {
      clearAdminSessionCookie(res);
      return res.status(200).json({ success: true, authenticated: false });
    }

    return res.status(405).json({
      success: false,
      error: "Metodo nao permitido. Use GET, POST ou DELETE.",
    });
  } catch (error) {
    const statusCode = Number(error?.statusCode) || 500;
    return res.status(statusCode).json({
      success: false,
      error:
        statusCode >= 500
          ? "Erro interno ao processar sessao administrativa."
          : error.message || "Erro na requisicao.",
    });
  }
}
