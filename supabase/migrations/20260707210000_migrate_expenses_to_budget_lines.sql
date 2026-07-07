-- M9 — Bascule vers le modèle unifié : migre project_expenses → budget_lines
-- (dépenses « projet », task_id NULL), re-pointe les éventuels devis, puis
-- SUPPRIME project_expenses. Les vues ne comptent plus que budget_lines.

-- 1) Migration des dépenses en lignes de budget « projet » (payé = montant).
--    Colonne temporaire pour re-pointer les fichiers devis vers la nouvelle ligne.
ALTER TABLE public.budget_lines ADD COLUMN IF NOT EXISTS legacy_expense_id UUID;

INSERT INTO public.budget_lines (
  project_id, task_id, label, url, planned_amount, paid_amount, created_at,
  legacy_expense_id
)
SELECT project_id, NULL, label, NULL, NULL, amount, created_at, id
FROM public.project_expenses;

-- 2) Devis rattachés à une dépense → rattachés à la nouvelle ligne.
UPDATE public.project_files pf
SET budget_line_id = bl.id, expense_id = NULL
FROM public.budget_lines bl
WHERE bl.legacy_expense_id = pf.expense_id AND pf.expense_id IS NOT NULL;

-- 3) Nettoyage : colonne temporaire, colonne expense_id, table project_expenses.
ALTER TABLE public.budget_lines DROP COLUMN legacy_expense_id;
ALTER TABLE public.project_files DROP COLUMN IF EXISTS expense_id;
DROP TABLE IF EXISTS public.project_expenses CASCADE;

-- 4) Vues : « dépensé » = Σ budget_lines.paid uniquement (source unique).
CREATE OR REPLACE VIEW public.project_overview
WITH (security_invoker = true) AS
SELECT
  p.id, p.property_id, p.name, p.description, p.status, p.budget, p.priority,
  p.created_at, p.updated_at,
  COALESCE(t.total_tasks, 0)::int AS total_tasks,
  COALESCE(t.done_tasks, 0)::int AS done_tasks,
  COALESCE(bl.paid, 0)::numeric AS spent,
  COALESCE(bl.planned, 0)::numeric AS planned
FROM public.projects p
LEFT JOIN (
  SELECT project_id, COUNT(*) AS total_tasks,
         COUNT(*) FILTER (WHERE is_done) AS done_tasks
  FROM public.project_tasks GROUP BY project_id
) t ON t.project_id = p.id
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
         SUM(COALESCE(bl.paid, 0)) AS total_spent
  FROM public.projects p
  LEFT JOIN (
    SELECT project_id, SUM(paid_amount) AS paid
    FROM public.budget_lines GROUP BY project_id
  ) bl ON bl.project_id = p.id
  GROUP BY p.property_id
) agg ON agg.property_id = pr.id;

GRANT SELECT ON public.property_overview TO authenticated;
