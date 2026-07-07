import { useState } from 'react';
import {
	useBudgetLines,
	useBudgetLineMutations,
	type BudgetLineInput,
} from '@/hooks/useBudgetLines';
import type { BudgetLine } from '@/types/BudgetLine';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatEuro } from '@/lib/utils';
import {
	ExternalLink,
	Pencil,
	Trash2,
	Plus,
	Loader2,
	Check,
} from 'lucide-react';

const parseAmount = (s: string): number | null => {
	const t = s.trim().replace(',', '.');
	if (t === '') return null;
	const n = Number(t);
	return Number.isFinite(n) ? n : null;
};

/** Formulaire d'une ligne (partagé ajout / édition inline). */
function LineFields({
	initial,
	pending,
	submitLabel,
	onSubmit,
	onCancel,
}: {
	initial?: BudgetLine;
	pending: boolean;
	submitLabel: string;
	onSubmit: (input: Omit<BudgetLineInput, 'task_id'>) => void;
	onCancel?: () => void;
}) {
	const [label, setLabel] = useState(initial?.label ?? '');
	const [url, setUrl] = useState(initial?.url ?? '');
	const [planned, setPlanned] = useState(
		initial?.planned_amount != null ? String(initial.planned_amount) : ''
	);
	const [paid, setPaid] = useState(
		initial?.paid_amount != null ? String(initial.paid_amount) : ''
	);

	const submit = (e: React.FormEvent) => {
		e.preventDefault();
		const l = label.trim();
		if (!l) return;
		onSubmit({
			label: l,
			url: url.trim() || null,
			planned_amount: parseAmount(planned),
			paid_amount: parseAmount(paid),
		});
		if (!initial) {
			setLabel('');
			setUrl('');
			setPlanned('');
			setPaid('');
		}
	};

	return (
		<form
			onSubmit={submit}
			className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end"
		>
			<Input
				value={label}
				onChange={(e) => setLabel(e.target.value)}
				placeholder="Libellé (ex. Carrelage 20m²)"
				aria-label="Libellé de la ligne"
				className="sm:min-w-40 sm:flex-1"
			/>
			<Input
				value={url}
				onChange={(e) => setUrl(e.target.value)}
				placeholder="Lien magasin (optionnel)"
				aria-label="Lien magasin"
				inputMode="url"
				className="sm:min-w-40 sm:flex-1"
			/>
			<Input
				value={planned}
				onChange={(e) => setPlanned(e.target.value)}
				placeholder="Prévu €"
				aria-label="Montant prévu"
				inputMode="decimal"
				className="sm:w-24"
			/>
			<Input
				value={paid}
				onChange={(e) => setPaid(e.target.value)}
				placeholder="Payé €"
				aria-label="Montant payé"
				inputMode="decimal"
				className="sm:w-24"
			/>
			<div className="flex gap-2">
				<Button type="submit" disabled={pending || !label.trim()}>
					{pending ? (
						<Loader2 className="h-4 w-4 animate-spin" />
					) : initial ? (
						<Check className="h-4 w-4" />
					) : (
						<Plus className="h-4 w-4" />
					)}
					<span className="sm:sr-only">{submitLabel}</span>
				</Button>
				{onCancel && (
					<Button type="button" variant="ghost" onClick={onCancel}>
						Annuler
					</Button>
				)}
			</div>
		</form>
	);
}

/** Ligne en lecture. */
function LineRow({
	line,
	onEdit,
	onDelete,
}: {
	line: BudgetLine;
	onEdit: () => void;
	onDelete: () => void;
}) {
	const paid = line.paid_amount != null;
	return (
		<li className="flex items-center gap-3 py-2">
			<div className="min-w-0 flex-1">
				<div className="flex items-center gap-2">
					<span className="truncate font-medium">{line.label}</span>
					{line.url && (
						<a
							href={line.url}
							target="_blank"
							rel="noreferrer"
							aria-label={`Ouvrir l'article ${line.label}`}
							className="shrink-0 text-muted-foreground hover:text-foreground"
						>
							<ExternalLink className="h-4 w-4" />
						</a>
					)}
				</div>
				<p className="text-sm text-muted-foreground">
					{line.planned_amount != null
						? `prévu ${formatEuro(line.planned_amount)}`
						: 'prévu —'}
					{' · '}
					{paid ? (
						<span className="text-foreground">
							payé {formatEuro(line.paid_amount as number)}
						</span>
					) : (
						'à acheter'
					)}
				</p>
			</div>
			<Button
				variant="ghost"
				size="icon"
				className="h-8 w-8 shrink-0"
				onClick={onEdit}
				aria-label={`Modifier la ligne ${line.label}`}
			>
				<Pencil className="h-4 w-4" />
			</Button>
			<Button
				variant="ghost"
				size="icon"
				className="h-8 w-8 shrink-0"
				onClick={onDelete}
				aria-label={`Supprimer la ligne ${line.label}`}
			>
				<Trash2 className="h-4 w-4" />
			</Button>
		</li>
	);
}

/**
 * Lignes de budget d'une tâche (ou du projet si taskId = null). Réutilisé en
 * M9 pour les dépenses projet. Cf. [[Detail-tache]] / ADR-007.
 */
export default function TaskBudgetLines({
	projectId,
	propertyId,
	taskId,
}: {
	projectId: string;
	propertyId?: string;
	taskId: string | null;
}) {
	const { data: allLines, isLoading, error } = useBudgetLines(projectId);
	const { createLine, updateLine, deleteLine } = useBudgetLineMutations(
		projectId,
		propertyId
	);
	const [editingId, setEditingId] = useState<string | null>(null);

	const lines = allLines.filter((l) => l.task_id === taskId);
	const totalPlanned = lines.reduce(
		(s, l) => s + Number(l.planned_amount ?? 0),
		0
	);
	const totalPaid = lines.reduce((s, l) => s + Number(l.paid_amount ?? 0), 0);

	if (isLoading) {
		return (
			<p className="py-2 text-sm text-muted-foreground">
				Chargement des achats…
			</p>
		);
	}
	if (error) {
		return (
			<p className="py-2 text-sm text-destructive">
				Impossible de charger les achats.
			</p>
		);
	}

	return (
		<div className="space-y-4">
			{lines.length > 0 ? (
				<ul className="divide-y">
					{lines.map((line) =>
						editingId === line.id ? (
							<li key={line.id} className="py-2">
								<LineFields
									initial={line}
									pending={updateLine.isPending}
									submitLabel="Enregistrer"
									onCancel={() => setEditingId(null)}
									onSubmit={(input) =>
										updateLine.mutate(
											{ id: line.id, updates: input },
											{
												onSuccess: () =>
													setEditingId(null),
											}
										)
									}
								/>
							</li>
						) : (
							<LineRow
								key={line.id}
								line={line}
								onEdit={() => setEditingId(line.id)}
								onDelete={() => deleteLine.mutate(line.id)}
							/>
						)
					)}
				</ul>
			) : (
				<p className="py-1 text-sm text-muted-foreground">
					Aucun achat. Ajoutez ce qu'il faut acheter/payer.
				</p>
			)}

			{lines.length > 0 && (
				<p className="text-sm text-muted-foreground">
					Prévu{' '}
					<span className="font-medium text-foreground">
						{formatEuro(totalPlanned)}
					</span>{' '}
					· Payé{' '}
					<span className="font-medium text-foreground">
						{formatEuro(totalPaid)}
					</span>
				</p>
			)}

			<div className="border-t pt-3">
				<LineFields
					pending={createLine.isPending}
					submitLabel="Ajouter"
					onSubmit={(input) =>
						createLine.mutate({ ...input, task_id: taskId })
					}
				/>
			</div>
		</div>
	);
}
