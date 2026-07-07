-- M7 — Socle « tâche-centré » (cf. ADR-007). Purement ADDITIF : ne casse pas
-- l'UI actuelle (project_expenses reste en place ; sa migration → budget_lines
-- et sa suppression se feront en M9 avec la refonte de l'onglet Budget).

-- 1) Description sur une tâche
ALTER TABLE public.project_tasks
  ADD COLUMN IF NOT EXISTS description TEXT;

-- 2) Table unifiée des lignes de budget (achats/postes).
--    project_id toujours ; task_id NULL = ligne « projet » (hors tâche).
CREATE TABLE IF NOT EXISTS public.budget_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  task_id UUID REFERENCES public.project_tasks(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  url TEXT,
  planned_amount NUMERIC,
  paid_amount NUMERIC,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS budget_lines_project_idx ON public.budget_lines(project_id);
CREATE INDEX IF NOT EXISTS budget_lines_task_idx ON public.budget_lines(task_id);

ALTER TABLE public.budget_lines ENABLE ROW LEVEL SECURITY;

-- RLS : réutilise le helper SECURITY DEFINER can_access_project (cf. dette RLS
-- documentée) — pas de sous-requête cross-table inline.
DROP POLICY IF EXISTS budget_lines_select ON public.budget_lines;
CREATE POLICY budget_lines_select ON public.budget_lines
  FOR SELECT USING (public.can_access_project(project_id));
DROP POLICY IF EXISTS budget_lines_insert ON public.budget_lines;
CREATE POLICY budget_lines_insert ON public.budget_lines
  FOR INSERT WITH CHECK (public.can_access_project(project_id));
DROP POLICY IF EXISTS budget_lines_update ON public.budget_lines;
CREATE POLICY budget_lines_update ON public.budget_lines
  FOR UPDATE USING (public.can_access_project(project_id))
  WITH CHECK (public.can_access_project(project_id));
DROP POLICY IF EXISTS budget_lines_delete ON public.budget_lines;
CREATE POLICY budget_lines_delete ON public.budget_lines
  FOR DELETE USING (public.can_access_project(project_id));

-- 3) Fichiers : rattachables à une tâche (photos) et à une ligne (devis/facture).
ALTER TABLE public.project_files
  ADD COLUMN IF NOT EXISTS task_id UUID REFERENCES public.project_tasks(id) ON DELETE CASCADE;
ALTER TABLE public.project_files
  ADD COLUMN IF NOT EXISTS budget_line_id UUID REFERENCES public.budget_lines(id) ON DELETE CASCADE;

-- 4) Vues d'agrégats : le « dépensé » cumule désormais project_expenses (legacy,
--    encore utilisé par l'UI) ET budget_lines.paid_amount ; on expose aussi le
--    « prévu » (Σ planned_amount). security_invoker impératif (RLS respectée).
CREATE OR REPLACE VIEW public.project_overview
WITH (security_invoker = true) AS
SELECT
  p.id, p.property_id, p.name, p.description, p.status, p.budget, p.priority,
  p.created_at, p.updated_at,
  COALESCE(t.total_tasks, 0)::int AS total_tasks,
  COALESCE(t.done_tasks, 0)::int AS done_tasks,
  COALESCE(e.spent, 0) + COALESCE(bl.paid, 0) AS spent,
  COALESCE(bl.planned, 0)::numeric AS planned
FROM public.projects p
LEFT JOIN (
  SELECT project_id, COUNT(*) AS total_tasks,
         COUNT(*) FILTER (WHERE is_done) AS done_tasks
  FROM public.project_tasks GROUP BY project_id
) t ON t.project_id = p.id
LEFT JOIN (
  SELECT project_id, SUM(amount) AS spent
  FROM public.project_expenses GROUP BY project_id
) e ON e.project_id = p.id
LEFT JOIN (
  SELECT project_id, SUM(paid_amount) AS paid, SUM(planned_amount) AS planned
  FROM public.budget_lines GROUP BY project_id
) bl ON bl.project_id = p.id;

GRANT SELECT ON public.project_overview TO authenticated;

CREATE OR REPLACE VIEW public.property_overview
WITH (security_invoker = true) AS
SELECT
  pr.id, pr.name, pr.owner_id, pr.created_at,
  COALESCE(agg.project_count, 0)::int AS project_count,
  COALESCE(agg.total_budget, 0)::numeric AS total_budget,
  COALESCE(agg.total_spent, 0)::numeric AS total_spent
FROM public.properties pr
LEFT JOIN (
  SELECT p.property_id,
         COUNT(*) AS project_count,
         SUM(p.budget) AS total_budget,
         SUM(COALESCE(ex.spent, 0) + COALESCE(bl.paid, 0)) AS total_spent
  FROM public.projects p
  LEFT JOIN (
    SELECT project_id, SUM(amount) AS spent
    FROM public.project_expenses GROUP BY project_id
  ) ex ON ex.project_id = p.id
  LEFT JOIN (
    SELECT project_id, SUM(paid_amount) AS paid
    FROM public.budget_lines GROUP BY project_id
  ) bl ON bl.project_id = p.id
  GROUP BY p.property_id
) agg ON agg.property_id = pr.id;

GRANT SELECT ON public.property_overview TO authenticated;
