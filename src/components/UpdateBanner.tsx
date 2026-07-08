import { useState } from 'react';
import { useVersionCheck } from '@/hooks/useVersionCheck';
import { Button } from '@/components/ui/button';
import { RefreshCw, X } from 'lucide-react';

/**
 * Bandeau « nouvelle version disponible » : s'affiche quand un build plus récent
 * est déployé (cf. useVersionCheck). « Recharger » recharge la page pour
 * récupérer le nouveau bundle (évite les soucis de cache SPA après déploiement).
 */
export default function UpdateBanner() {
	const hasUpdate = useVersionCheck();
	const [dismissed, setDismissed] = useState(false);

	if (!hasUpdate || dismissed) return null;

	return (
		<div className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-3 bg-primary px-10 py-2 text-center text-sm text-primary-foreground">
			<span>Une nouvelle version de l'application est disponible.</span>
			<Button
				size="sm"
				variant="secondary"
				onClick={() => window.location.reload()}
			>
				<RefreshCw className="mr-1 h-4 w-4" />
				Recharger
			</Button>
			<button
				type="button"
				aria-label="Ignorer"
				onClick={() => setDismissed(true)}
				className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 hover:bg-primary-foreground/10"
			>
				<X className="h-4 w-4" />
			</button>
		</div>
	);
}
