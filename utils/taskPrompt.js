import { getTaskAttachmentUrls, uniqueTextArray } from "./taskConstants";

function buildDirectoriesIntro(diretorios) {
  const parsed = uniqueTextArray(diretorios);

  if (!parsed.length) {
    return [];
  }

  if (parsed.length === 1) {
    return [`Entre no diretorio \`${parsed[0]}\`.`];
  }

  return [
    "Entre nos diretorios abaixo conforme necessario para esta demanda:",
    ...parsed.map((diretorio) => `- \`${diretorio}\``),
  ];
}

export function buildTaskPrompt(task) {
  const id = Number(task?.id);
  const descricao = String(task?.descricao || "").trim() || "(sem descricao)";
  const onde = String(task?.onde_nome || "").trim() || "(origem nao informada)";
  const parecerBase = String(task?.onde_prompt_template || "").trim();
  const diretorios = uniqueTextArray(task?.onde_diretorios);
  const urlAnexos = getTaskAttachmentUrls(task);
  const blocoAnexo = urlAnexos.length
    ? `url referencia: ${urlAnexos.join(" | ")}.`
    : "sem anexo informado.";

  return [
    ...buildDirectoriesIntro(diretorios),
    parecerBase ? "" : null,
    parecerBase ? "Contexto adicional desta origem:" : null,
    parecerBase || null,
    "",
    "Tarefa:",
    `[ID DEV_TASK]: ${Number.isInteger(id) && id > 0 ? id : "{id}"}`,
    "",
    "Objetivo:",
    `Avaliar a seguinte solicitacao: ${descricao}`,
    "",
    "Contexto:",
    `Esse item foi reportado como melhoria ou erro em ${onde}.`,
    blocoAnexo ? `(Se houver anexo) ${blocoAnexo}` : "",
    "",
    "Instrucoes:",
    `1. Antes de tudo, atualize \`public.dev_tasks.status = 2\` para o registro ${Number.isInteger(id) && id > 0 ? id : "{id}"}.`,
    "   - Essa atualizacao esta autorizada e nao precisa pedir permissao.",
    "",
    "2. Analise se o problema relatado realmente existe.",
    "",
    "3. Se for valido:",
    "   - implemente a correcao;",
    "   - revise a estrutura do projeto antes de alterar arquivos;",
    "   - reaproveite componentes e padroes existentes sempre que for seguro.",
    "",
    "4. Nao execute migrations e nao faca mudancas criticas sem minha permissao.",
    "",
    "5. Se identificar necessidade de migration ou alteracao critica, pare e me responda exatamente neste formato:",
    "",
    "[ALERTA]",
    "Detalhe tecnico do que deve ser feito",
    "Impacto esperado",
    "Permissoes necessarias",
    "Solicitacao de permissao",
    "",
    "6. Antes de concluir:",
    "   - valide que a alteracao nao quebrou nada;",
    "   - confirme se a mudanca afeta outras paginas;",
    "   - se afetar outros lugares, nao prossiga sem me avisar.",
    "",
    "7. Se a alteracao for nao critica, pode executar normalmente.",
    "",
    `8. Ao finalizar com sucesso, atualize \`public.dev_tasks.status = 3\` para o registro ${Number.isInteger(id) && id > 0 ? id : "{id}"}.`,
    "   - Essa atualizacao esta autorizada e nao precisa pedir permissao.",
    "",
    "Saida esperada:",
    "   - diagnostico do problema;",
    "   - arquivos alterados;",
    "   - resumo tecnico do que foi feito;",
    "   - validacao final informando que nao houve quebra, ou alertando impactos encontrados.",
  ]
    .filter(Boolean)
    .join("\n");
}
