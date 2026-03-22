# dev-task

Projeto em Next.js para abertura e acompanhamento de tasks com:

- pagina publica de listagem e criacao em `/task/list`
- area administrativa protegida por senha em `/task/admin`
- cadastro de `Onde`, pastas de referencia e prompt extra
- migrations SQL em `infra/migrations`
- suporte a Docker com app publicado na porta fixa `12001`

## Setup

1. Copie `.env.example` para `.env`
2. Ajuste pelo menos `PASSWORD_ADMIN`
3. Rode `npm run server:up`
4. O boot vai esperar o banco e executar `npm run migration:up` automaticamente
5. Rode `npm run server:logs` se quiser acompanhar a subida
6. Acesse `http://localhost:12001`

## Docker

O fluxo recomendado para desenvolvimento e deploy local e subir tudo com Docker Compose.

1. Copie `.env.example` para `.env`
2. Ajuste pelo menos `PASSWORD_ADMIN`
3. Rode `npm run server:up`
4. Acesse `http://localhost:12001`

O Compose sobe dois servicos:

- `postgres`: banco Postgres 16 com volume persistente
- `app`: container Next.js do `dev-task`

Portas publicadas no host:

- app: `http://localhost:12001`
- postgres: `localhost:12002`

No boot do container da aplicacao, o projeto faz automaticamente:

1. espera o banco responder
2. executa `npm run migration:up`
3. sobe o app na porta fixa `12001`

Comandos uteis:

- `npm run server:up`
- `npm run server:down`
- `npm run server:logs`
- `npm run docker:up`
- `npm run docker:down`
- `npm run docker:logs`

Se a sua instalacao do Docker usar o plugin novo, os comandos equivalentes sao:

- `docker compose up --build`
- `docker compose down`
- `docker compose logs -f app`

## Uploads

Se quiser anexos por imagem, configure tambem `BLOB_READ_WRITE_TOKEN`.
