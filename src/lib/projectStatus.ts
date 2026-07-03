import type { ProjectStatus } from '@/types/Project';

/** Libellés FR des statuts projet — source unique (page projet, listes, cartes). */
export const STATUS_LABELS: Record<ProjectStatus, string> = {
	todo: 'À faire',
	in_progress: 'En cours',
	done: 'Terminé',
};

/** Variante de Badge par statut. */
export const STATUS_VARIANT: Record<
	ProjectStatus,
	'secondary' | 'default' | 'outline'
> = {
	todo: 'outline',
	in_progress: 'default',
	done: 'secondary',
};

/** % d'avancement (tâches faites / total), 0 si aucune tâche. */
export const taskProgress = (done: number, total: number) =>
	total > 0 ? Math.round((done / total) * 100) : 0;
