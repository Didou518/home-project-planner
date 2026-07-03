-- Vue d'agrégats bien : colonnes de `properties` + nombre de projets, budget
-- total prévu et total dépensé (somme sur les projets du bien). Sert à enrichir
-- les cartes de la liste des biens sans N+1.
-- `security_invoker = true` : la RLS des tables sous-jacentes s'applique.

CREATE OR REPLACE VIEW public.property_overview
WITH (security_invoker = true) AS
SELECT
    pr.id,
    pr.name,
    pr.owner_id,
    pr.created_at,
    COALESCE(agg.project_count, 0)::int AS project_count,
    COALESCE(agg.total_budget, 0)::numeric AS total_budget,
    COALESCE(agg.total_spent, 0)::numeric AS total_spent
FROM public.properties pr
LEFT JOIN (
    SELECT
        p.property_id,
        COUNT(*) AS project_count,
        SUM(p.budget) AS total_budget,
        SUM(ex.spent) AS total_spent
    FROM public.projects p
    LEFT JOIN (
        SELECT project_id, SUM(amount) AS spent
        FROM public.project_expenses
        GROUP BY project_id
    ) ex ON ex.project_id = p.id
    GROUP BY p.property_id
) agg ON agg.property_id = pr.id;

GRANT SELECT ON public.property_overview TO authenticated;
