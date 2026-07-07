import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
	getBudgetLines,
	createBudgetLine,
	updateBudgetLine,
	deleteBudgetLine,
} from '@/integrations/supabase/client';
import type { BudgetLine } from '@/types/BudgetLine';
import { toast } from 'sonner';

/** Champs éditables d'une ligne de budget (à la création / mise à jour). */
export type BudgetLineInput = {
	task_id?: string | null;
	label: string;
	url?: string | null;
	planned_amount?: number | null;
	paid_amount?: number | null;
};

/** Toutes les lignes de budget d'un projet (tâches + projet). Filtrage par
 *  tâche côté composant pour partager un seul cache. */
export const useBudgetLines = (projectId: string) => {
	const { data, isLoading, error } = useQuery({
		queryKey: ['budget_lines', projectId],
		queryFn: () => getBudgetLines(projectId),
		enabled: !!projectId,
	});

	return { data: (data ?? []) as BudgetLine[], isLoading, error };
};

/** Mutations lignes de budget. Invalide les agrégats (vue overview) pour que
 *  les cartes/KPI (dashboard, biens, projets) reflètent le nouveau payé. */
export const useBudgetLineMutations = (
	projectId: string,
	propertyId?: string
) => {
	const queryClient = useQueryClient();
	const key = ['budget_lines', projectId];

	const invalidate = () => {
		queryClient.invalidateQueries({ queryKey: key });
		queryClient.invalidateQueries({ queryKey: ['all_projects'] });
		queryClient.invalidateQueries({ queryKey: ['properties'] });
		if (propertyId) {
			queryClient.invalidateQueries({
				queryKey: ['projects', propertyId],
			});
		}
	};

	const createLine = useMutation({
		mutationFn: (input: BudgetLineInput) =>
			createBudgetLine({ project_id: projectId, ...input }),
		onSuccess: invalidate,
		onError: () => toast.error("Impossible d'ajouter la ligne"),
	});

	const updateLine = useMutation({
		mutationFn: ({
			id,
			updates,
		}: {
			id: string;
			updates: Partial<BudgetLineInput>;
		}) => updateBudgetLine(id, updates),
		onSuccess: invalidate,
		onError: () => toast.error('Impossible de modifier la ligne'),
	});

	const deleteLine = useMutation({
		mutationFn: (id: string) => deleteBudgetLine(id),
		onSuccess: invalidate,
		onError: () => toast.error('Impossible de supprimer la ligne'),
	});

	return { createLine, updateLine, deleteLine };
};
