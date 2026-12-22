import type { APIRoute } from 'astro';
import {
	CSP,
	SCENARIOS,
	VARIANTS,
	stagePage,
	type Scenario,
	type Variant,
} from '@root/pages/internal/status-page/_stage';

export const getStaticPaths = () =>
	Object.keys(VARIANTS).flatMap((variant) => SCENARIOS.map((s) => ({ params: { variant, scenario: s.id } })));

export const GET: APIRoute = async ({ params }) =>
	new Response(await stagePage(params.variant as Variant, params.scenario as Scenario), {
		headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': CSP },
	});
