import { useQuery } from '@tanstack/react-query';
import { getProperties, getAllProjects } from '@/integrations/supabase/client';

type DashboardProject = {
	id: string;
	property_id: string;
	name: string;
	status: string;
	budget: number | null;
	spent: number;
};

/** Agrégats du tableau de bord (biens, projets, budget prévu / dépensé). */
export const useDashboard = () => {
	const properties = useQuery({
		queryKey: ['properties'],
		queryFn: getProperties,
	});
	const projects = useQuery({
		queryKey: ['all_projects'],
		queryFn: getAllProjects,
	});

	const allProjects = (projects.data ?? []) as DashboardProject[];
	const inProgress = allProjects.filter((p) => p.status === 'in_progress');
	const totalSpent = allProjects.reduce((sum, p) => sum + Number(p.spent), 0);
	const totalBudget = allProjects.reduce(
		(sum, p) => sum + Number(p.budget ?? 0),
		0
	);

	return {
		isLoading: properties.isLoading || projects.isLoading,
		error: properties.error || projects.error,
		biensCount: properties.data?.length ?? 0,
		projectsCount: allProjects.length,
		inProgress,
		totalSpent,
		totalBudget,
	};
};
