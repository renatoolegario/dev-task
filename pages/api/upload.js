import fs from "node:fs/promises";
import { put } from "@vercel/blob";
import { formidable } from "formidable";

function parseForm(req) {
  return new Promise((resolve, reject) => {
    const form = formidable({
      multiples: false,
      maxFiles: 1,
      maxFileSize: 8 * 1024 * 1024,
      allowEmptyFiles: false,
    });

    form.parse(req, (error, fields, files) => {
      if (error) {
        reject(error);
        return;
      }

      resolve({ fields, files });
    });
  });
}

function getSingleFile(files) {
  const entries = Object.values(files || {});
  const file = entries[0];

  if (!file) {
    return null;
  }

  return Array.isArray(file) ? file[0] : file;
}

function sanitizeFilename(name) {
  return String(name || "arquivo")
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-");
}

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      return res.status(405).json({
        success: false,
        error: "Metodo nao permitido. Use POST.",
      });
    }

    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return res.status(503).json({
        success: false,
        error:
          "BLOB_READ_WRITE_TOKEN nao configurado. Configure o upload antes de enviar anexos.",
      });
    }

    const { files } = await parseForm(req);
    const file = getSingleFile(files);

    if (!file) {
      return res.status(400).json({
        success: false,
        error: "Nenhum arquivo enviado.",
      });
    }

    if (!String(file.mimetype || "").startsWith("image/")) {
      return res.status(400).json({
        success: false,
        error: "Apenas imagens sao permitidas.",
      });
    }

    const fileBuffer = await fs.readFile(file.filepath);
    const pathname = `tasks/${Date.now()}-${sanitizeFilename(
      file.originalFilename,
    )}`;

    const blob = await put(pathname, fileBuffer, {
      access: "public",
      addRandomSuffix: false,
    });

    return res.status(200).json({
      success: true,
      url: blob.url,
    });
  } catch (error) {
    console.error("[/api/upload] erro:", error);
    return res.status(500).json({
      success: false,
      error: "Erro ao processar upload do anexo.",
    });
  }
}
