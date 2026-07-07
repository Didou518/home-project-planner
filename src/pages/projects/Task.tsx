import Breadcrumbs, { type Crumb } from '@/components/Breadcrumbs';
import Heading1 from '@/components/Heading1';
import PageTemplate from '@/components/PageTemplate';
import PageMessage from '@/components/PageMessage';
import DeleteModal from '@/components/DeleteModal';
import TaskBudgetLines from '@/components/task/TaskBudgetLines';
import ProjectPhotos from '@/components/project/ProjectPhotos';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useParams, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { useProperty } from '@/hooks/useProperty';
import { useProject } from '@/hooks/useProject';
import {
	useProjectTask,
	useProjectTaskMutations,
} from '@/hooks/useProjectTasks';
import type { ProjectTask } from '@/types/ProjectTask';

export default function TaskPage() {
	const { id: propertyId, projectId, taskId } = useParams();
	const navigate = useNavigate();

	const { data: property } = useProperty(propertyId ?? '');
	const { data: project } = useProject(projectId ?? '');
	const { data: taskData, isLoading, error } = useProjectTask(taskId ?? '');
	const { updateTask, deleteTask } = useProjectTaskMutations(projectId ?? '');

	if (isLoading) {
		return <PageMessage loading />;
	}
	if (error) {
		return (
			<PageMessage
				title="Erreur de chargement"
				description="Impossible de charger cette tâche. Réessayez plus tard."
				backTo={`/properties/${propertyId}/projects/${projectId}`}
				backLabel="Retour au projet"
			/>
		);
	}
	const task = taskData as ProjectTask | null;
	if (!task) {
		return (
			<PageMessage
				title="Tâche introuvable"
				description="Cette tâche n'existe pas ou n'est plus accessible."
				backTo={`/properties/${propertyId}/projects/${projectId}`}
				backLabel="Retour au projet"
			/>
		);
	}

	const breadcrumbs: Crumb[] = [
		{ label: 'Accueil', to: '/' },
		{ label: 'Biens', to: '/properties' },
		{
			label: property?.name ?? 'Bien',
			to: `/properties/${propertyId}`,
		},
		{ label: 'Projets', to: `/properties/${propertyId}/projects` },
		{
			label: project?.name ?? 'Projet',
			to: `/properties/${propertyId}/projects/${projectId}`,
		},
		{
			label: task.label,
			to: `/properties/${propertyId}/projects/${projectId}/tasks/${task.id}`,
		},
	];

	const saveField = (field: 'label' | 'description', value: string) => {
		const next = field === 'label' ? value.trim() : value;
		if (field === 'label' && !next) return; // ne pas vider le nom
		if ((task[field] ?? '') === next) return;
		updateTask.mutate({ id: task.id, updates: { [field]: next } });
	};

	return (
		<>
			<Breadcrumbs crumbs={breadcrumbs} />
			<PageTemplate>
				<div className="flex flex-col gap-6">
					<div className="flex flex-wrap items-start justify-between gap-4">
						<Heading1>{task.label}</Heading1>
						<DeleteModal
							onDelete={() =>
								deleteTask.mutate(task.id, {
									onSuccess: () => {
										toast.success('Tâche supprimée');
										navigate(
											`/properties/${propertyId}/projects/${projectId}`
										);
									},
								})
							}
						/>
					</div>

					<Card>
						<CardHeader>
							<CardTitle>Détails</CardTitle>
						</CardHeader>
						<CardContent className="space-y-4">
							<div className="flex items-center gap-2">
								<Checkbox
									id="task-done"
									checked={task.is_done}
									className="size-5"
									onCheckedChange={(checked) =>
										updateTask.mutate({
											id: task.id,
											updates: {
												is_done: checked === true,
											},
										})
									}
								/>
								<Label htmlFor="task-done">Terminée</Label>
							</div>
							<div className="space-y-1">
								<Label htmlFor="task-name">Nom</Label>
								<Input
									id="task-name"
									key={`name-${task.id}`}
									defaultValue={task.label}
									onBlur={(e) =>
										saveField('label', e.target.value)
									}
								/>
							</div>
							<div className="space-y-1">
								<Label htmlFor="task-desc">Description</Label>
								<Textarea
									id="task-desc"
									key={`desc-${task.id}`}
									defaultValue={task.description ?? ''}
									placeholder="Ajouter une description…"
									onBlur={(e) =>
										saveField('description', e.target.value)
									}
								/>
							</div>
						</CardContent>
					</Card>

					<Card>
						<CardHeader>
							<CardTitle>Achats & budget</CardTitle>
						</CardHeader>
						<CardContent>
							<TaskBudgetLines
								projectId={projectId ?? ''}
								propertyId={propertyId}
								taskId={task.id}
							/>
						</CardContent>
					</Card>

					<Card>
						<CardHeader>
							<CardTitle>Photos</CardTitle>
						</CardHeader>
						<CardContent>
							<ProjectPhotos
								projectId={projectId ?? ''}
								taskId={task.id}
							/>
						</CardContent>
					</Card>
				</div>
			</PageTemplate>
		</>
	);
}
