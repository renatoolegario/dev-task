INSERT INTO public.dev_task_ondes (nome, diretorios, prompt_template, ativo)
VALUES
  (
    'Geral',
    ARRAY['dev-task'],
    'Use o projeto dev-task como referencia principal para avaliar a solicitacao.',
    true
  ),
  (
    'Landing Page',
    ARRAY['dev-task'],
    'Considere a pagina inicial em / como ponto principal desta solicitacao.',
    true
  ),
  (
    'Listagem Publica',
    ARRAY['dev-task'],
    'Considere a pagina publica de tarefas em /task/list e preserve o fluxo de abertura de tasks.',
    true
  ),
  (
    'Admin',
    ARRAY['dev-task'],
    'Considere a area administrativa em /task/admin, incluindo autenticacao por senha e gestao de origens.',
    true
  )
ON CONFLICT (nome) DO UPDATE SET
  diretorios = EXCLUDED.diretorios,
  prompt_template = EXCLUDED.prompt_template,
  ativo = EXCLUDED.ativo,
  updated_at = now();

