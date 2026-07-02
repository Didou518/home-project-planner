import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from './ui/button';
import { Trash2 } from 'lucide-react';

export default function DeleteModal({
	onDelete,
	className,
}: {
	onDelete: () => void;
	className?: string;
}) {
	return (
		<AlertDialog>
			<AlertDialogTrigger asChild>
				{/* Déclencheur volontairement discret (outline) pour éviter les
				    clics accidentels ; le rouge reste sur l'action de confirmation. */}
				<Button
					variant="outline"
					className={`text-destructive hover:text-destructive ${className ?? ''}`}
				>
					<Trash2 /> Supprimer
				</Button>
			</AlertDialogTrigger>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>
						Êtes-vous absolument sûr ?
					</AlertDialogTitle>
					<AlertDialogDescription>
						Cette action est irréversible. Elle supprimera
						définitivement l'objet et toutes ses données associées.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>Annuler</AlertDialogCancel>
					<AlertDialogAction
						className="bg-destructive"
						onClick={onDelete}
					>
						<Trash2 /> Supprimer
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
