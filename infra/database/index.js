import pg from "pg";

const { Pool } = pg;

let pool;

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

export function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error("Variavel DATABASE_URL nao configurada.");
  }

  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: resolveSslConfig(),
    });
  }

  return pool;
}

export async function getClient() {
  return getPool().connect();
}

export async function query(text, params = []) {
  const client = await getClient();

  try {
    return await client.query(text, params);
  } finally {
    client.release();
  }
}
