/**
 * Ligne de budget unifiée (cf. ADR-007) : un poste/achat.
 * `task_id` NULL = ligne « projet » (hors tâche). `planned_amount` = prévu,
 * `paid_amount` = payé (rempli une fois acheté ; NULL = à acheter/payer).
 */
export type BudgetLine = {
	id: string;
	project_id: string;
	task_id: string | null;
	label: string;
	url: string | null;
	planned_amount: number | null;
	paid_amount: number | null;
	created_at: string;
};
