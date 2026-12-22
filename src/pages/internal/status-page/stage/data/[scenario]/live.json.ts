import type { APIRoute } from 'astro';
import { SCENARIOS, liveJson, type Scenario } from '@root/pages/internal/status-page/_stage';

// No file for `error`: the page finds nothing here, which is the state it shows.
export const getStaticPaths = () =>
	SCENARIOS.filter((s) => s.id !== 'error').map((s) => ({ params: { scenario: s.id } }));

export const GET: APIRoute = async ({ params }) => Response.json(await liveJson(params.scenario as Scenario));
