/**
 * Garde-fou contre le crash « NotFoundError: Failed to execute 'removeChild' /
 * 'insertBefore' on 'Node': The node ... is not a child of this node ».
 *
 * Ce crash survient quand une **traduction automatique** du navigateur (Samsung
 * Internet, Google Translate…) ou une extension modifie le DOM géré par React
 * (elle enveloppe/déplace des nœuds texte). Lors d'un re-render ou d'une
 * navigation, React tente de retirer/insérer un nœud qui n'est plus là où il le
 * croit → une exception non rattrapée qui fait tomber toute l'app sur « Oups ».
 *
 * On rend ces deux opérations **tolérantes** : si le nœud n'est pas (ou plus)
 * enfant du parent visé, on renvoie sans jeter (au lieu de crasher). En
 * fonctionnement normal, `parentNode === this` et le comportement est identique.
 *
 * Cf. facebook/react#11538. À importer **avant** le rendu React (main.tsx).
 */
if (typeof Node === 'function' && Node.prototype) {
	const originalRemoveChild = Node.prototype.removeChild;
	Node.prototype.removeChild = function <T extends Node>(
		this: Node,
		child: T
	): T {
		if (child.parentNode !== this) {
			return child;
		}
		return originalRemoveChild.call(this, child) as T;
	};

	const originalInsertBefore = Node.prototype.insertBefore;
	Node.prototype.insertBefore = function <T extends Node>(
		this: Node,
		newNode: T,
		referenceNode: Node | null
	): T {
		if (referenceNode && referenceNode.parentNode !== this) {
			return newNode;
		}
		return originalInsertBefore.call(this, newNode, referenceNode) as T;
	};
}
