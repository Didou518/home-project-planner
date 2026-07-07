import { useState } from 'react';
import { NavLink } from 'react-router';
import {
	useProjectTasks,
	useProjectTaskMutations,
} from '@/hooks/useProjectTasks';
import { useBudgetLines } from '@/hooks/useBudgetLines';
import type { ProjectTask } from '@/types/ProjectTask';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatEuro } from '@/lib/utils';
import { Plus, Loader2, ChevronRight } from 'lucide-react';

export default function ProjectTasks({
	projectId,
	propertyId,
}: {
	projectId: string;
	propertyId: string;
}) {
	const { data, isLoading, error } = useProjectTasks(projectId);
	const { addTask, toggleTask } = useProjectTaskMutations(projectId);
	const { data: budgetLines } = useBudgetLines(projectId);
	const [label, setLabel] = useState('');

	const tasks = (data ?? []) as ProjectTask[];

	// Mini-totaux prévu/payé par tâche (depuis les lignes de budget).
	const totalsByTask = new Map<string, { planned: number; paid: number }>();
	for (const line of budgetLines) {
		if (!line.task_id) continue;
		const cur = totalsByTask.get(line.task_id) ?? { planned: 0, paid: 0 };
		cur.planned += Number(line.planned_amount ?? 0);
		cur.paid += Number(line.paid_amount ?? 0);
		totalsByTask.set(line.task_id, cur);
	}

	const handleAdd = (e: React.FormEvent) => {
		e.preventDefault();
		const trimmed = label.trim();
		if (!trimmed) return;
		addTask.mutate(trimmed);
		setLabel('');
	};

	if (isLoading) {
		return (
			<p className="py-4 text-sm text-muted-foreground">
				Chargement des tâches…
			</p>
		);
	}
	if (error) {
		return (
			<p className="py-4 text-sm text-destructive">
				Impossible de charger les tâches.
			</p>
		);
	}

	return (
		<div className="space-y-4">
			{tasks.length > 0 ? (
				<ul className="divide-y">
					{tasks.map((task) => {
						const totals = totalsByTask.get(task.id);
						return (
							<li
								key={task.id}
								className="flex items-center gap-3 py-1.5"
							>
								<Checkbox
									checked={task.is_done}
									className="size-5 shrink-0"
									aria-label={`Marquer « ${task.label} » terminée`}
									onCheckedChange={(checked) =>
										toggleTask.mutate({
											id: task.id,
											isDone: checked === true,
										})
									}
								/>
								<NavLink
									to={`/properties/${propertyId}/projects/${projectId}/tasks/${task.id}`}
									className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-md px-1 py-1 hover:bg-accent"
								>
									<span
										className={`min-w-0 truncate text-sm ${
											task.is_done
												? 'text-muted-foreground line-through'
												: ''
										}`}
									>
										{task.label}
									</span>
									<span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
										{totals &&
										(totals.planned > 0 ||
											totals.paid > 0) ? (
											<span className="hidden sm:inline">
												prévu{' '}
												{formatEuro(totals.planned)} ·
												payé {formatEuro(totals.paid)}
											</span>
										) : null}
										<ChevronRight className="h-4 w-4" />
									</span>
								</NavLink>
							</li>
						);
					})}
				</ul>
			) : (
				<p className="py-2 text-sm text-muted-foreground">
					Aucune tâche. Ajoutez la première étape pour suivre
					l'avancement.
				</p>
			)}

			<form onSubmit={handleAdd} className="flex items-center gap-2">
				<Input
					value={label}
					onChange={(e) => setLabel(e.target.value)}
					placeholder="Ajouter une tâche…"
					aria-label="Nouvelle tâche"
				/>
				<Button
					type="submit"
					size="icon"
					disabled={addTask.isPending || !label.trim()}
					aria-label="Ajouter la tâche"
				>
					{addTask.isPending ? (
						<Loader2 className="h-4 w-4 animate-spin" />
					) : (
						<Plus className="h-4 w-4" />
					)}
				</Button>
			</form>
		</div>
	);
}
