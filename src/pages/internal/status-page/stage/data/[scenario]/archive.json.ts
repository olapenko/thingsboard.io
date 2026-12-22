import type { APIRoute } from 'astro';
import { SCENARIOS, archiveJson, type Scenario } from '@root/pages/internal/status-page/_stage';

export const getStaticPaths = () =>
	SCENARIOS.filter((s) => s.id !== 'error').map((s) => ({ params: { scenario: s.id } }));

export const GET: APIRoute = async ({ params }) => Response.json(await archiveJson(params.scenario as Scenario));
