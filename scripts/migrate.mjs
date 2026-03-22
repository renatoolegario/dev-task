import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import pg from "pg";
import { fileURLToPath } from "node:url";

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const migrationsDir = path.join(__dirname, "..", "infra", "migrations");

function resolveSslConfig() {
  if (process.env.DATABASE_SSL === "0") {
    return undefined;
  }

  if (
    process.env.DATABASE_SSL === "1" ||
    process.env.NODE_ENV === "production"
  ) {
    return { rejectUnauthorized: false };
  }

  return undefined;
}

async function run() {
  if (!process.env.DATABASE_URL) {
    throw new Error("Variavel DATABASE_URL nao configurada.");
  }

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: resolveSslConfig(),
  });
  const client = await pool.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.dev_task_migrations (
        id serial PRIMARY KEY,
        filename varchar(255) NOT NULL UNIQUE,
        applied_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    const filenames = (await fs.readdir(migrationsDir))
      .filter((filename) => filename.endsWith(".sql"))
      .sort();

    for (const filename of filenames) {
      const alreadyApplied = await client.query(
        `SELECT 1 FROM public.dev_task_migrations WHERE filename = $1 LIMIT 1;`,
        [filename],
      );

      if (alreadyApplied.rowCount > 0) {
        console.info(`[migrations] ignorando ${filename} (ja aplicada)`);
        continue;
      }

      const sql = await fs.readFile(path.join(migrationsDir, filename), "utf8");

      console.info(`[migrations] aplicando ${filename}`);
      await client.query("BEGIN");
      await client.query(sql);
      await client.query(
        `INSERT INTO public.dev_task_migrations (filename) VALUES ($1);`,
        [filename],
      );
      await client.query("COMMIT");
    }

    console.info("[migrations] concluido");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch((error) => {
  console.error("[migrations] erro:", error);
  process.exitCode = 1;
});
