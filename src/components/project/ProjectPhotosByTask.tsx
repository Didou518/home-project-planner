import { useRef } from 'react';
import {
	useProjectFiles,
	useProjectFileMutations,
} from '@/hooks/useProjectFiles';
import { useProjectTasks } from '@/hooks/useProjectTasks';
import type { ProjectFile } from '@/types/ProjectFile';
import type { ProjectTask } from '@/types/ProjectTask';
import { SignedImage } from './ProjectPhotos';
import { Button } from '@/components/ui/button';
import { ImagePlus, Trash2, Loader2 } from 'lucide-react';

/** Grille de vignettes avec suppression. */
function PhotoGrid({
	photos,
	onDelete,
}: {
	photos: ProjectFile[];
	onDelete: (file: ProjectFile) => void;
}) {
	return (
		<ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
			{photos.map((file) => (
				<li key={file.id} className="group relative">
					<SignedImage file={file} />
					<Button
						variant="destructive"
						size="icon"
						className="absolute right-1 top-1 h-7 w-7 opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
						onClick={() => onDelete(file)}
						aria-label={`Supprimer la photo : ${file.name}`}
					>
						<Trash2 className="h-4 w-4" />
					</Button>
				</li>
			))}
		</ul>
	);
}

/**
 * Onglet Photos du projet — **agrégat groupé par tâche** (cf. ADR-007 / M10) :
 * une section par tâche ayant des photos + une section « Projet / direct » pour
 * les photos uploadées ici (task_id NULL). L'ajout ci-dessus crée des photos
 * directes ; pour rattacher à une tâche, on ajoute depuis la page tâche.
 */
export default function ProjectPhotosByTask({
	projectId,
}: {
	projectId: string;
}) {
	const { data, isLoading, error } = useProjectFiles(projectId);
	const { data: tasksData } = useProjectTasks(projectId);
	const { uploadFile, deleteFile } = useProjectFileMutations(projectId);
	const inputRef = useRef<HTMLInputElement>(null);

	const photos = ((data ?? []) as ProjectFile[]).filter(
		(f) => f.kind === 'photo'
	);
	const tasks = (tasksData ?? []) as ProjectTask[];

	const byTask = new Map<string, ProjectFile[]>();
	const direct: ProjectFile[] = [];
	for (const photo of photos) {
		if (photo.task_id) {
			const list = byTask.get(photo.task_id) ?? [];
			list.push(photo);
			byTask.set(photo.task_id, list);
		} else {
			direct.push(photo);
		}
	}
	const tasksWithPhotos = tasks.filter((t) => byTask.has(t.id));

	const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
		const files = Array.from(e.target.files ?? []);
		files.forEach((file) => uploadFile.mutate({ kind: 'photo', file }));
		e.target.value = '';
	};

	if (isLoading) {
		return (
			<p className="py-4 text-sm text-muted-foreground">
				Chargement des photos…
			</p>
		);
	}
	if (error) {
		return (
			<p className="py-4 text-sm text-destructive">
				Impossible de charger les photos.
			</p>
		);
	}

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<p className="text-sm text-muted-foreground">
					Toutes les photos du projet, regroupées par tâche.
				</p>
				<input
					ref={inputRef}
					type="file"
					accept="image/*"
					multiple
					className="hidden"
					onChange={onPick}
				/>
				<Button
					size="sm"
					onClick={() => inputRef.current?.click()}
					disabled={uploadFile.isPending}
				>
					{uploadFile.isPending ? (
						<Loader2 className="mr-2 h-4 w-4 animate-spin" />
					) : (
						<ImagePlus className="mr-2 h-4 w-4" />
					)}
					Ajouter des photos
				</Button>
			</div>

			{photos.length === 0 ? (
				<p className="py-2 text-sm text-muted-foreground">
					Aucune photo. Ajoutez-en ici, ou depuis une tâche.
				</p>
			) : (
				<>
					{tasksWithPhotos.map((task) => (
						<section key={task.id} className="space-y-2">
							<h3 className="text-sm font-medium">
								{task.label}{' '}
								<span className="text-muted-foreground">
									({byTask.get(task.id)!.length})
								</span>
							</h3>
							<PhotoGrid
								photos={byTask.get(task.id)!}
								onDelete={(file) => deleteFile.mutate(file)}
							/>
						</section>
					))}

					{direct.length > 0 && (
						<section className="space-y-2">
							<h3 className="text-sm font-medium">
								Projet / direct{' '}
								<span className="text-muted-foreground">
									({direct.length})
								</span>
							</h3>
							<PhotoGrid
								photos={direct}
								onDelete={(file) => deleteFile.mutate(file)}
							/>
						</section>
					)}
				</>
			)}
		</div>
	);
}
