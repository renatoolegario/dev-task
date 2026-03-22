CREATE TABLE IF NOT EXISTS public.dev_task_ondes (
  id serial PRIMARY KEY,
  nome varchar(255) NOT NULL UNIQUE,
  diretorios text[] NOT NULL DEFAULT ARRAY[]::text[],
  prompt_template text,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.dev_tasks (
  id serial PRIMARY KEY,
  onde_id integer NOT NULL REFERENCES public.dev_task_ondes(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  descricao text NOT NULL,
  quem varchar(255),
  url_anexo text,
  url_anexos text[],
  status integer NOT NULL DEFAULT 1,
  git_commit varchar(120),
  parecer text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT dev_tasks_status_check CHECK (status IN (1, 2, 3))
);

CREATE INDEX IF NOT EXISTS dev_tasks_status_idx
  ON public.dev_tasks (status);

CREATE INDEX IF NOT EXISTS dev_tasks_onde_idx
  ON public.dev_tasks (onde_id);

CREATE INDEX IF NOT EXISTS dev_tasks_status_onde_id_idx
  ON public.dev_tasks (status, onde_id, id DESC);

CREATE OR REPLACE FUNCTION public.dev_task_touch_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS dev_task_ondes_touch_updated_at ON public.dev_task_ondes;
CREATE TRIGGER dev_task_ondes_touch_updated_at
BEFORE UPDATE ON public.dev_task_ondes
FOR EACH ROW
EXECUTE FUNCTION public.dev_task_touch_updated_at();

DROP TRIGGER IF EXISTS dev_tasks_touch_updated_at ON public.dev_tasks;
CREATE TRIGGER dev_tasks_touch_updated_at
BEFORE UPDATE ON public.dev_tasks
FOR EACH ROW
EXECUTE FUNCTION public.dev_task_touch_updated_at();

