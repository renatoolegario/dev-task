import crypto from "node:crypto";
import cookie from "cookie";

const COOKIE_NAME = "dev_task_admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;

function createHttpError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function getPasswordValue() {
  const password = String(process.env.PASSWORD_ADMIN || "").trim();

  if (!password) {
    throw createHttpError("Variavel PASSWORD_ADMIN nao configurada.", 500);
  }

  return password;
}

function getSessionSecret() {
  return String(process.env.ADMIN_SESSION_SECRET || getPasswordValue());
}

function createSignature(payload) {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
}

function parseToken(token) {
  const [payload, signature] = String(token || "").split(".");

  if (!payload || !signature) {
    return null;
  }

  const expected = createSignature(payload);

  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return null;
  }

  const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  if (!parsed?.exp || Number(parsed.exp) < Date.now()) {
    return null;
  }

  return parsed;
}

export function verifyAdminPassword(password) {
  const expected = Buffer.from(getPasswordValue());
  const received = Buffer.from(String(password || ""));

  if (expected.length !== received.length) {
    return false;
  }

  return crypto.timingSafeEqual(received, expected);
}

export function createAdminSessionToken() {
  const payload = Buffer.from(
    JSON.stringify({
      exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
    }),
  ).toString("base64url");

  return `${payload}.${createSignature(payload)}`;
}

export function setAdminSessionCookie(res) {
  res.setHeader(
    "Set-Cookie",
    cookie.serialize(COOKIE_NAME, createAdminSessionToken(), {
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      maxAge: SESSION_MAX_AGE_SECONDS,
      secure: process.env.NODE_ENV === "production",
    }),
  );
}

export function clearAdminSessionCookie(res) {
  res.setHeader(
    "Set-Cookie",
    cookie.serialize(COOKIE_NAME, "", {
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      expires: new Date(0),
      secure: process.env.NODE_ENV === "production",
    }),
  );
}

export function isAdminAuthenticatedRequest(req) {
  const cookies = cookie.parse(req.headers.cookie || "");
  return Boolean(parseToken(cookies[COOKIE_NAME]));
}

export function requireAdminSession(req, res) {
  if (!isAdminAuthenticatedRequest(req)) {
    res.status(401).json({
      success: false,
      error: "Sessao administrativa invalida ou expirada.",
    });
    return false;
  }

  return true;
}
