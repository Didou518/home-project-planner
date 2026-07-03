import Breadcrumbs, { type Crumb } from '@/components/Breadcrumbs';
import Heading1 from '@/components/Heading1';
import PageTemplate from '@/components/PageTemplate';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Home, FolderKanban } from 'lucide-react';
import { NavLink } from 'react-router';
import { useProperties } from '@/hooks/useProperties';
import type { PropertyOverview } from '@/types/Property';
import { formatEuro } from '@/lib/utils';

const breadcrumbs: Crumb[] = [
	{ label: 'Accueil', to: '/' },
	{ label: 'Biens', to: '/properties' },
];

export default function PropertiesPage() {
	const { data, isLoading, error } = useProperties();
	const properties = (data ?? []) as PropertyOverview[];

	return (
		<>
			<Breadcrumbs crumbs={breadcrumbs} />
			<PageTemplate>
				<div className="flex flex-col gap-6">
					<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
						<Heading1>Mes biens</Heading1>
						<NavLink
							to="/properties/new"
							className="w-full sm:w-auto"
						>
							<Button className="w-full sm:w-auto">
								<Plus className="mr-2 h-4 w-4" />
								Ajouter un bien
							</Button>
						</NavLink>
					</div>

					{isLoading ? (
						<p className="mt-8">Chargement...</p>
					) : error ? (
						<p className="mt-8 text-destructive">
							Impossible de charger vos biens. Réessayez plus
							tard.
						</p>
					) : properties.length > 0 ? (
						<ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
							{properties.map((property) => (
								<li key={property.id}>
									<NavLink
										to={`/properties/${property.id}`}
										className="block h-full"
									>
										<Card className="h-full gap-2 transition-colors hover:bg-accent cursor-pointer">
											<CardHeader>
												<div className="flex items-center gap-2">
													<Home className="h-4 w-4 shrink-0 text-muted-foreground" />
													<CardTitle className="truncate text-base">
														{property.name}
													</CardTitle>
												</div>
											</CardHeader>
											<CardContent className="flex items-center gap-2 text-sm text-muted-foreground">
												<FolderKanban className="h-4 w-4" />
												<span>
													{property.project_count}{' '}
													projet
													{property.project_count > 1
														? 's'
														: ''}{' '}
													·{' '}
													{formatEuro(
														property.total_spent
													)}{' '}
													dépensés
												</span>
											</CardContent>
										</Card>
									</NavLink>
								</li>
							))}
						</ul>
					) : (
						<div className="py-8 text-center text-muted-foreground">
							<Home className="mx-auto mb-4 h-12 w-12 opacity-50" />
							<p>Aucun bien</p>
							<p className="mt-2 text-sm">
								Créez votre premier bien pour commencer
							</p>
						</div>
					)}
				</div>
			</PageTemplate>
		</>
	);
}
