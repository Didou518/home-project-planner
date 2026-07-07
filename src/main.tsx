// Garde-fou DOM AVANT tout rendu : neutralise le crash removeChild/insertBefore
// provoqué par la traduction auto du navigateur (cf. domGuard.ts).
import './lib/domGuard';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<App />
	</StrictMode>
);
