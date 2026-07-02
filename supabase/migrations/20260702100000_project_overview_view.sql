-- Vue d'agrégats projet : expose, en plus des colonnes de `projects`, le
-- nombre de tâches (total / faites) et le total dépensé. Sert à enrichir les
-- cartes/listes (avancement + budget visibles au coup d'œil) sans N+1.
--
-- `security_invoker = true` (PG15+) : la vue s'exécute avec les droits de
-- l'appelant → la RLS des tables sous-jacentes (can_access_*) s'applique
-- normalement. SANS ça, une vue s'exécuterait avec les droits du propriétaire
-- et contournerait la RLS (faille).

CREATE OR REPLACE VIEW public.project_overview
WITH (security_invoker = true) AS
SELECT
    p.id,
    p.property_id,
    p.name,
    p.description,
    p.status,
    p.budget,
    p.priority,
    p.created_at,
    p.updated_at,
    COALESCE(t.total_tasks, 0)::int AS total_tasks,
    COALESCE(t.done_tasks, 0)::int AS done_tasks,
    COALESCE(e.spent, 0)::numeric AS spent
FROM public.projects p
LEFT JOIN (
    SELECT
        project_id,
        COUNT(*) AS total_tasks,
        COUNT(*) FILTER (WHERE is_done) AS done_tasks
    FROM public.project_tasks
    GROUP BY project_id
) t ON t.project_id = p.id
LEFT JOIN (
    SELECT project_id, SUM(amount) AS spent
    FROM public.project_expenses
    GROUP BY project_id
) e ON e.project_id = p.id;

GRANT SELECT ON public.project_overview TO authenticated;
