# dev-task

Projeto em Next.js para abertura e acompanhamento de tasks com:

- pagina publica de listagem e criacao em `/task/list`
- area administrativa protegida por senha em `/task/admin`
- cadastro de `Onde`, pastas de referencia e prompt extra
- migrations SQL em `infra/migrations`
- aplicacao publicada na porta fixa `12001`

## Setup

1. Copie `.env.example` para `.env`
2. Configure `DATABASE_URL` e `PASSWORD_ADMIN`
3. Rode `npm install`
4. Execute `npm run migration:up` manualmente no ambiente em que o banco estiver acessivel
5. Rode `npm run dev`
6. Acesse `http://localhost:12001`

## Uploads

Se quiser anexos por imagem, configure tambem `BLOB_READ_WRITE_TOKEN`.
