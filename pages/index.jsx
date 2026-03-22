import Head from "next/head";
import NextLink from "next/link";
import {
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import CodeRoundedIcon from "@mui/icons-material/CodeRounded";
import ConstructionRoundedIcon from "@mui/icons-material/ConstructionRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import LockRoundedIcon from "@mui/icons-material/LockRounded";
import RouteRoundedIcon from "@mui/icons-material/RouteRounded";
import SettingsSuggestRoundedIcon from "@mui/icons-material/SettingsSuggestRounded";
import StorageRoundedIcon from "@mui/icons-material/StorageRounded";

const setupSteps = [
  {
    numero: "01",
    titulo: "Copie o .env",
    descricao:
      "Crie seu arquivo local de ambiente a partir do exemplo versionado no repositório.",
    comando: "cp .env.example .env",
  },
  {
    numero: "02",
    titulo: "Ajuste as credenciais",
    descricao:
      "Defina a senha do admin e, se quiser, personalize as credenciais do Postgres local antes de subir o stack.",
    comando:
      "PASSWORD_ADMIN=minha_senha_admin\nADMIN_SESSION_SECRET=troque_este_valor",
  },
  {
    numero: "03",
    titulo: "Suba o servidor",
    descricao:
      "Esse comando sobe app e Postgres em Docker, publica o painel na 12001 e o banco na 12002.",
    comando: "npm run server:up",
  },
  {
    numero: "04",
    titulo: "O boot faz migrate automaticamente",
    descricao:
      "No up do servidor, o container aguarda o banco responder e executa as migrations antes de iniciar o Next.js.",
    comando: "npm run server:logs",
  },
  {
    numero: "05",
    titulo: "Acesse os servicos",
    descricao:
      "Com tudo no ar, abra a aplicacao no navegador e conecte no Postgres externo se precisar inspecionar dados.",
    comando: "App: http://localhost:12001\nPostgres: localhost:12002",
  },
];

const envItems = [
  {
    nome: "POSTGRES_DB",
    obrigatorio: false,
    descricao:
      "Nome do banco criado pelo container Postgres local. O valor padrao do exemplo e dev_task.",
  },
  {
    nome: "POSTGRES_USER",
    obrigatorio: false,
    descricao:
      "Usuario usado pelo Postgres do Docker Compose. O exemplo padrao usa devtask.",
  },
  {
    nome: "POSTGRES_PASSWORD",
    obrigatorio: false,
    descricao:
      "Senha do Postgres local exposto em localhost:12002 para clientes externos como DBeaver ou psql.",
  },
  {
    nome: "DATABASE_URL",
    obrigatorio: true,
    descricao:
      "Conexao usada pela aplicacao e pelas migrations. No Docker local, ela aponta para postgres:5432 dentro da rede interna.",
  },
  {
    nome: "PASSWORD_ADMIN",
    obrigatorio: true,
    descricao:
      "Senha exigida para entrar em /task/admin e liberar operacoes administrativas.",
  },
  {
    nome: "ADMIN_SESSION_SECRET",
    obrigatorio: false,
    descricao:
      "Chave usada para assinar a sessao do admin. Se faltar, o projeto usa PASSWORD_ADMIN como fallback.",
  },
  {
    nome: "BLOB_READ_WRITE_TOKEN",
    obrigatorio: false,
    descricao:
      "Necessario apenas se voce quiser permitir upload de imagens como anexo.",
  },
];

const routeItems = [
  {
    rota: "/",
    descricao:
      "Landing page com tutorial, setup e links principais do projeto.",
  },
  {
    rota: "/task/list",
    descricao:
      "Area publica para criar tasks e acompanhar o fluxo por status e Onde.",
  },
  {
    rota: "/task/admin",
    descricao:
      "Area protegida por senha com edicao de tasks, copy de prompt e cadastro de Onde.",
  },
  {
    rota: "/api/task, /api/onde, /api/admin/session",
    descricao:
      "Endpoints para listagem, cadastro, autenticacao admin e manutencao das origens.",
  },
];

const promptPreview = `Entre nos diretorios abaixo conforme necessario para esta demanda:
- \`{onde}\`

Contexto adicional desta origem:
Revise os componentes da area, reaproveite os padroes existentes e mantenha compatibilidade com o fluxo atual.

Tarefa:
[ID DEV_TASK]: {id}

Objetivo:
Avaliar a seguinte solicitacao: {task.description}

Contexto:
Esse item foi reportado como melhoria ou erro em \`{onde}\`.
(Se houver anexo) url referencia: {url-do-anexo-opcional}.

Instrucoes:
1. Antes de tudo, atualize \`public.dev_tasks.status = 2\` para o registro {id}.
   - Essa atualizacao esta autorizada e nao precisa pedir permissao.
2. Analise se o problema relatado realmente existe.
3. Se for valido:
   - implemente a correcao;
   - revise a estrutura do projeto antes de alterar arquivos;
   - reaproveite componentes e padroes existentes sempre que for seguro.
4. Nao execute migrations e nao faca mudancas criticas sem minha permissao.
5. Se identificar necessidade de migration ou alteracao critica, pare e me responda exatamente neste formato:

[ALERTA]
Detalhe tecnico do que deve ser feito
Impacto esperado
Permissoes necessarias
Solicitacao de permissao

6. Antes de concluir:
   - valide que a alteracao nao quebrou nada;
   - confirme se a mudanca afeta outras paginas;
   - se afetar outros lugares, nao prossiga sem me avisar.
7. Se a alteracao for nao critica, pode executar normalmente.
8. Ao finalizar com sucesso, atualize \`public.dev_tasks.status = 3\` para o registro {id}.
   - Essa atualizacao esta autorizada e nao precisa pedir permissao.

Saida esperada:
   - diagnostico do problema;
   - arquivos alterados;
   - resumo tecnico do que foi feito;
   - validacao final informando que nao houve quebra, ou alertando impactos encontrados.`;

export default function HomePage() {
  return (
    <>
      <Head>
        <title>dev-task</title>
      </Head>

      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }}>
        <Stack spacing={3}>
          <Paper
            variant="outlined"
            sx={{
              p: { xs: 3, md: 5 },
              borderRadius: 4,
              background:
                "linear-gradient(135deg, rgba(255,255,255,0.98) 0%, rgba(244,251,242,0.98) 100%)",
            }}
          >
            <Stack spacing={2.5}>
              <Chip
                label="Tutorial rapido"
                color="success"
                sx={{ alignSelf: "flex-start" }}
              />
              <Typography variant="h3" fontWeight={800}>
                dev-task
              </Typography>
              <Typography variant="h6" color="text.secondary">
                Um painel simples para abrir tasks, acompanhar por status,
                filtrar por origem e operar em modo admin com prompt copiavel,
                pronto para subir em Docker.
              </Typography>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <Button
                  component={NextLink}
                  href="/task/list"
                  variant="contained"
                  endIcon={<ArrowForwardRoundedIcon />}
                >
                  Abrir lista publica
                </Button>
                <Button
                  component={NextLink}
                  href="/task/admin"
                  variant="outlined"
                  endIcon={<LockRoundedIcon />}
                >
                  Entrar no admin
                </Button>
              </Stack>
            </Stack>
          </Paper>

          <Paper
            variant="outlined"
            sx={{ p: { xs: 3, md: 4 }, borderRadius: 4 }}
          >
            <Stack spacing={3}>
              <Stack spacing={1}>
                <Chip
                  label="Server setup"
                  color="primary"
                  variant="outlined"
                  sx={{ alignSelf: "flex-start" }}
                />
                <Typography variant="h4" fontWeight={800}>
                  Como configurar o projeto
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  Este projeto foi pensado para ser entendido rapidamente por
                  quem acabou de clonar o repositorio. O fluxo abaixo cobre o
                  setup minimo para subir servidor e banco localmente do jeito
                  recomendado.
                </Typography>
              </Stack>

              <Stack spacing={2}>
                {setupSteps.map((step) => (
                  <Paper
                    key={step.numero}
                    variant="outlined"
                    sx={{
                      p: 2.5,
                      borderRadius: 3,
                      background:
                        "linear-gradient(135deg, rgba(255,255,255,0.98) 0%, rgba(248,251,255,0.98) 100%)",
                    }}
                  >
                    <Stack spacing={1.5}>
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Chip
                          label={step.numero}
                          color="primary"
                          sx={{ fontWeight: 700 }}
                        />
                        <Typography variant="h6" fontWeight={700}>
                          {step.titulo}
                        </Typography>
                      </Stack>

                      <Typography variant="body2" color="text.secondary">
                        {step.descricao}
                      </Typography>

                      <Box
                        component="pre"
                        sx={{
                          m: 0,
                          px: 2,
                          py: 1.5,
                          borderRadius: 2,
                          overflowX: "auto",
                          backgroundColor: "#111827",
                          color: "#f9fafb",
                          fontSize: 14,
                          fontFamily:
                            '"JetBrains Mono", "Fira Code", "Consolas", monospace',
                        }}
                      >
                        {step.comando}
                      </Box>
                    </Stack>
                  </Paper>
                ))}
              </Stack>
            </Stack>
          </Paper>

          <Stack spacing={2}>
            <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
              <Stack spacing={2}>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <SettingsSuggestRoundedIcon color="primary" />
                  <Typography variant="h6" fontWeight={700}>
                    Variaveis de ambiente
                  </Typography>
                </Stack>

                {envItems.map((item, index) => (
                  <Box key={item.nome}>
                    {index > 0 ? <Divider sx={{ mb: 2 }} /> : null}
                    <Stack spacing={0.75}>
                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        flexWrap="wrap"
                        useFlexGap
                      >
                        <Chip
                          label={item.nome}
                          variant="outlined"
                          sx={{ fontWeight: 600 }}
                        />
                        <Chip
                          label={item.obrigatorio ? "Obrigatoria" : "Opcional"}
                          color={item.obrigatorio ? "warning" : "default"}
                          size="small"
                        />
                      </Stack>

                      <Typography variant="body2" color="text.secondary">
                        {item.descricao}
                      </Typography>
                    </Stack>
                  </Box>
                ))}
              </Stack>
            </Paper>

            <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
              <Stack spacing={2}>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <StorageRoundedIcon color="primary" />
                  <Typography variant="h6" fontWeight={700}>
                    Estrutura e fluxo
                  </Typography>
                </Stack>

                <Stack spacing={1.5}>
                  <Stack direction="row" spacing={1.25} alignItems="flex-start">
                    <ConstructionRoundedIcon color="primary" sx={{ mt: 0.2 }} />
                    <Typography variant="body2" color="text.secondary">
                      O comando <strong>npm run server:up</strong> sobe o stack
                      completo com app e Postgres via Docker Compose.
                    </Typography>
                  </Stack>

                  <Stack direction="row" spacing={1.25} alignItems="flex-start">
                    <DashboardRoundedIcon color="primary" sx={{ mt: 0.2 }} />
                    <Typography variant="body2" color="text.secondary">
                      Durante o boot do app, o container espera o banco e roda
                      <strong> npm run migration:up</strong> automaticamente
                      antes de iniciar o Next.js.
                    </Typography>
                  </Stack>

                  <Stack direction="row" spacing={1.25} alignItems="flex-start">
                    <LockRoundedIcon color="primary" sx={{ mt: 0.2 }} />
                    <Typography variant="body2" color="text.secondary">
                      A aplicacao web fica em <strong>localhost:12001</strong> e
                      o Postgres externo fica em{" "}
                      <strong>localhost:12002</strong>.
                    </Typography>
                  </Stack>

                  <Stack direction="row" spacing={1.25} alignItems="flex-start">
                    <CodeRoundedIcon color="primary" sx={{ mt: 0.2 }} />
                    <Typography variant="body2" color="text.secondary">
                      O admin exige a senha em <strong>PASSWORD_ADMIN</strong> e
                      libera editar tasks, copiar prompt e manter o cadastro de
                      <strong> Onde</strong>.
                    </Typography>
                  </Stack>

                  <Stack direction="row" spacing={1.25} alignItems="flex-start">
                    <CodeRoundedIcon color="primary" sx={{ mt: 0.2 }} />
                    <Typography variant="body2" color="text.secondary">
                      Se <strong>BLOB_READ_WRITE_TOKEN</strong> estiver vazio, a
                      aplicacao continua funcionando, mas uploads de imagem
                      ficam indisponiveis.
                    </Typography>
                  </Stack>
                </Stack>
              </Stack>
            </Paper>
          </Stack>

          <Paper
            variant="outlined"
            sx={{ p: { xs: 3, md: 4 }, borderRadius: 4 }}
          >
            <Stack spacing={3}>
              <Stack spacing={1}>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <ContentCopyRoundedIcon color="primary" />
                  <Typography variant="h6" fontWeight={700}>
                    Sugestao de prompt
                  </Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  O modo admin gera um copy inspirado no fluxo do
                  facilitaAgro-Developer. O texto abaixo e um exemplo pronto do
                  que sera enviado, ja com espaco para diretarios, contexto da
                  origem, descricao da task e regras de execucao.
                </Typography>
              </Stack>

              <Stack spacing={1.5}>
                <Paper
                  variant="outlined"
                  sx={{
                    p: 2.5,
                    borderRadius: 3,
                    backgroundColor: "rgba(17, 24, 39, 0.02)",
                  }}
                >
                  <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                    1. Como usar no projeto
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Cadastre o <strong>Onde</strong> no admin, informe as pastas
                    de referencia e escreva um prompt extra com regras tecnicas
                    daquele modulo.
                  </Typography>
                </Paper>

                <Paper
                  variant="outlined"
                  sx={{
                    p: 2.5,
                    borderRadius: 3,
                    backgroundColor: "rgba(17, 24, 39, 0.02)",
                  }}
                >
                  <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                    2. O que entra automaticamente
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    O sistema encaixa ID, descricao, anexos, origem, status e
                    instrucoes de seguranca antes de copiar o prompt final.
                  </Typography>
                </Paper>

                <Paper
                  variant="outlined"
                  sx={{
                    p: 2.5,
                    borderRadius: 3,
                    backgroundColor: "rgba(17, 24, 39, 0.02)",
                  }}
                >
                  <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                    3. Quando personalizar
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Se cada origem tiver um contexto diferente, ajuste apenas o
                    prompt salvo no cadastro de <strong>Onde</strong>. O
                    restante do formato continua padronizado.
                  </Typography>
                </Paper>

                <Box
                  component="pre"
                  sx={{
                    m: 0,
                    px: 2.5,
                    py: 2.25,
                    borderRadius: 3,
                    overflowX: "auto",
                    backgroundColor: "#111827",
                    color: "#f9fafb",
                    fontSize: 13,
                    lineHeight: 1.6,
                    fontFamily:
                      '"JetBrains Mono", "Fira Code", "Consolas", monospace',
                  }}
                >
                  {promptPreview}
                </Box>
              </Stack>
            </Stack>
          </Paper>

          <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
            <Stack spacing={2}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <RouteRoundedIcon color="primary" />
                <Typography variant="h6" fontWeight={700}>
                  Rotas principais
                </Typography>
              </Stack>

              <Stack spacing={1.5}>
                {routeItems.map((item) => (
                  <Paper
                    key={item.rota}
                    variant="outlined"
                    sx={{ p: 2.5, borderRadius: 3 }}
                  >
                    <Stack spacing={1}>
                      <Typography variant="subtitle1" fontWeight={700}>
                        {item.rota}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {item.descricao}
                      </Typography>
                    </Stack>
                  </Paper>
                ))}
              </Stack>
            </Stack>
          </Paper>
        </Stack>
      </Container>
    </>
  );
}
