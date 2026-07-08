import { useEffect, useState } from 'react';

/**
 * Détecte qu'un nouveau build a été déployé : sonde `/version.json` (émis à la
 * build) et compare à la version embarquée (`__APP_VERSION__`). Vérifie au
 * montage, toutes les 60 s, et au retour de focus sur l'onglet. Ignoré en dev
 * (pas de version.json servi). Réseau en échec → ignoré silencieusement.
 */
export function useVersionCheck() {
	const [hasUpdate, setHasUpdate] = useState(false);

	useEffect(() => {
		if (import.meta.env.DEV) return;
		let active = true;

		const check = async () => {
			try {
				const res = await fetch(`/version.json?t=${Date.now()}`, {
					cache: 'no-store',
				});
				if (!res.ok) return;
				const data = (await res.json()) as { version?: string };
				if (
					active &&
					data.version &&
					data.version !== __APP_VERSION__
				) {
					setHasUpdate(true);
				}
			} catch {
				// hors ligne / erreur réseau : on réessaiera au prochain tick
			}
		};

		check();
		const id = window.setInterval(check, 60_000);
		const onFocus = () => check();
		window.addEventListener('focus', onFocus);

		return () => {
			active = false;
			window.clearInterval(id);
			window.removeEventListener('focus', onFocus);
		};
	}, []);

	return hasUpdate;
}
