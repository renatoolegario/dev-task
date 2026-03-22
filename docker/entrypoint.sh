#!/bin/sh
set -eu

echo "[docker] aguardando conexao com o banco..."
node scripts/wait-for-db.mjs

echo "[docker] aplicando migrations..."
npm run migration:up

echo "[docker] iniciando aplicacao na porta 12001..."
exec npm run start
