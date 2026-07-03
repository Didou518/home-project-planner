export type Property = {
	id: string;
	name: string;
	created_at: string;
	owner_id: string;
};

/** Bien + agrégats de la vue `property_overview` (nb projets, budget, dépensé). */
export type PropertyOverview = Property & {
	project_count: number;
	total_budget: number;
	total_spent: number;
};
