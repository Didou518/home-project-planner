import { useState } from 'react';
import { NavLink } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { updateProject, queryClient } from '@/integrations/supabase/client';
import { useBudgetLines } from '@/hooks/useBudgetLines';
import { useProjectTasks } from '@/hooks/useProjectTasks';
import TaskBudgetLines from '@/components/task/TaskBudgetLines';
import type { ProjectTask } from '@/types/ProjectTask';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { formatEuro } from '@/lib/utils';
import { toast } from 'sonner';
import { Loader2, ChevronRight } from 'lucide-react';

/**
 * Onglet Budget clarifié (cf. ADR-007 / 02_UX/Ecrans/Onglet-budget) :
 * Enveloppe (saisie) / Prévu (Σ prévu) / Payé (Σ payé) + achats par tâche
 * (lecture) + dépenses projet (hors tâche, éditables).
 */
export default function ProjectBudget({
	projectId,
	propertyId,
	budget,
}: {
	projectId: string;
	propertyId: string;
	budget: number | null;
}) {
	const { data: lines, isLoading, error } = useBudgetLines(projectId);
	const { data: tasksData } = useProjectTasks(projectId);
	const tasks = (tasksData ?? []) as ProjectTask[];

	const envelope = budget == null ? null : Number(budget);
	const planned = lines.reduce(
		(s, l) => s + Number(l.planned_amount ?? 0),
		0
	);
	const paid = lines.reduce((s, l) => s + Number(l.paid_amount ?? 0), 0);
	const remaining = envelope != null ? envelope - paid : null;
	const pct =
		envelope && envelope > 0 ? Math.min(100, (paid / envelope) * 100) : 0;

	// Totaux par tâche (lignes rattachées à une tâche).
	const byTask = new Map<string, { planned: number; paid: number }>();
	for (const line of lines) {
		if (!line.task_id) continue;
		const cur = byTask.get(line.task_id) ?? { planned: 0, paid: 0 };
		cur.planned += Number(line.planned_amount ?? 0);
		cur.paid += Number(line.paid_amount ?? 0);
		byTask.set(line.task_id, cur);
	}
	const tasksWithLines = tasks.filter((t) => byTask.has(t.id));

	const [envInput, setEnvInput] = useState(
		envelope != null ? String(envelope) : ''
	);
	const envMutation = useMutation({
		mutationFn: (value: number | null) =>
			updateProject(projectId, { budget: value }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['project', projectId] });
			queryClient.invalidateQueries({ queryKey: ['all_projects'] });
			queryClient.invalidateQueries({ queryKey: ['properties'] });
		},
		onError: () => toast.error("Impossible d'enregistrer l'enveloppe"),
	});
	const saveEnvelope = (e: React.FormEvent) => {
		e.preventDefault();
		const trimmed = envInput.trim();
		const value = trimmed === '' ? null : Number(trimmed);
		if (value != null && (Number.isNaN(value) || value < 0)) {
			toast.error('Montant invalide');
			return;
		}
		envMutation.mutate(value);
	};

	if (isLoading) {
		return (
			<p className="py-4 text-sm text-muted-foreground">
				Chargement du budget…
			</p>
		);
	}
	if (error) {
		return (
			<p className="py-4 text-sm text-destructive">
				Impossible de charger le budget.
			</p>
		);
	}

	return (
		<div className="space-y-6">
			{/* Récapitulatif : Enveloppe / Prévu / Payé */}
			<div className="rounded-lg border p-4">
				<div className="grid grid-cols-3 gap-3">
					<div>
						<p className="text-xs text-muted-foreground">
							Enveloppe
						</p>
						<p className="text-lg font-semibold sm:text-xl">
							{envelope != null ? formatEuro(envelope) : '—'}
						</p>
					</div>
					<div>
						<p className="text-xs text-muted-foreground">
							Prévu (estimé)
						</p>
						<p className="text-lg font-semibold sm:text-xl">
							{formatEuro(planned)}
						</p>
					</div>
					<div>
						<p className="text-xs text-muted-foreground">
							Payé (réel)
						</p>
						<p className="text-lg font-semibold sm:text-xl">
							{formatEuro(paid)}
						</p>
					</div>
				</div>

				{envelope != null && (
					<div className="mt-4">
						<Progress
							value={pct}
							aria-label={`Payé ${formatEuro(paid)} sur enveloppe ${formatEuro(envelope)}`}
						/>
						<p className="mt-2 text-sm text-muted-foreground">
							Reste vs enveloppe :{' '}
							<span
								className={
									remaining != null && remaining < 0
										? 'font-medium text-destructive'
										: 'font-medium text-foreground'
								}
							>
								{remaining != null
									? formatEuro(remaining)
									: '—'}
							</span>
						</p>
					</div>
				)}

				<form
					onSubmit={saveEnvelope}
					className="mt-4 flex flex-wrap items-end gap-2"
				>
					<div className="space-y-1">
						<Label htmlFor="envelope">Enveloppe (€)</Label>
						<Input
							id="envelope"
							type="number"
							min="0"
							step="0.01"
							value={envInput}
							onChange={(e) => setEnvInput(e.target.value)}
							className="w-40"
							placeholder="—"
						/>
					</div>
					<Button
						type="submit"
						variant="outline"
						size="sm"
						disabled={envMutation.isPending}
					>
						{envMutation.isPending ? (
							<Loader2 className="h-4 w-4 animate-spin" />
						) : (
							'Enregistrer'
						)}
					</Button>
				</form>
			</div>

			{/* Achats par tâche (lecture seule ; édition sur la page tâche) */}
			{tasksWithLines.length > 0 && (
				<div className="space-y-2">
					<h3 className="text-sm font-medium">Achats par tâche</h3>
					<ul className="divide-y rounded-md border">
						{tasksWithLines.map((task) => {
							const totals = byTask.get(task.id)!;
							return (
								<li key={task.id}>
									<NavLink
										to={`/properties/${propertyId}/projects/${projectId}/tasks/${task.id}`}
										className="flex items-center justify-between gap-3 px-3 py-2 text-sm hover:bg-accent"
									>
										<span className="min-w-0 truncate">
											{task.label}
										</span>
										<span className="flex shrink-0 items-center gap-2 text-muted-foreground">
											<span className="hidden sm:inline">
												prévu{' '}
												{formatEuro(totals.planned)} ·
												payé {formatEuro(totals.paid)}
											</span>
											<ChevronRight className="h-4 w-4" />
										</span>
									</NavLink>
								</li>
							);
						})}
					</ul>
				</div>
			)}

			{/* Dépenses projet (hors tâche) — éditables ici */}
			<div className="space-y-2">
				<h3 className="text-sm font-medium">
					Dépenses projet (hors tâche)
				</h3>
				<TaskBudgetLines
					projectId={projectId}
					propertyId={propertyId}
					taskId={null}
				/>
			</div>
		</div>
	);
}
