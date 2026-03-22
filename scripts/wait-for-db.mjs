import "dotenv/config";
import pg from "pg";

const { Client } = pg;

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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForDatabase() {
  if (!process.env.DATABASE_URL) {
    throw new Error("Variavel DATABASE_URL nao configurada.");
  }

  const maxRetries = Number.parseInt(
    process.env.DATABASE_WAIT_MAX_RETRIES || "60",
    10,
  );
  const retryDelayMs = Number.parseInt(
    process.env.DATABASE_WAIT_RETRY_DELAY_MS || "2000",
    10,
  );

  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    const client = new Client({
      connectionString: process.env.DATABASE_URL,
      ssl: resolveSslConfig(),
    });

    try {
      await client.connect();
      await client.query("SELECT 1;");
      console.info(`[wait-for-db] conexao pronta na tentativa ${attempt}`);
      await client.end();
      return;
    } catch (error) {
      await client.end().catch(() => undefined);

      if (attempt === maxRetries) {
        throw error;
      }

      console.info(
        `[wait-for-db] tentativa ${attempt}/${maxRetries} falhou: ${error.message}`,
      );
      await sleep(retryDelayMs);
    }
  }
}

waitForDatabase().catch((error) => {
  console.error("[wait-for-db] erro:", error);
  process.exitCode = 1;
});
