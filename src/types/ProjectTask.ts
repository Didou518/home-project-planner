export type ProjectTask = {
	id: string;
	project_id: string;
	label: string;
	description: string | null;
	is_done: boolean;
	position: number;
	created_at: string;
};
