import type { APIRoute } from 'astro';
import { ANSWERED, checksLiveJson, type Scenario } from '@root/pages/internal/status-page/_stage';

export const getStaticPaths = () => ANSWERED.map((s) => ({ params: { scenario: s.id } }));

export const GET: APIRoute = async ({ params }) => Response.json(await checksLiveJson(params.scenario as Scenario));
