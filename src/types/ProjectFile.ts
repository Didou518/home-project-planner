export type ProjectFileKind = 'photo' | 'devis';

export type ProjectFile = {
	id: string;
	project_id: string;
	expense_id: string | null;
	// task_id : photo rattachée à une tâche (NULL = photo « projet/direct »).
	task_id: string | null;
	// budget_line_id : fichier (devis/facture) rattaché à une ligne de budget.
	budget_line_id: string | null;
	kind: ProjectFileKind;
	path: string;
	name: string;
	created_at: string;
};
