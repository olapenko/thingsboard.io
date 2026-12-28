import type { APIRoute } from 'astro';
import { ANSWERED, cloudLiveJson, type Scenario } from '@root/pages/internal/status-page/_stage';
import { CLOUD_REGIONS } from '@util/cloud-regions';

export const getStaticPaths = () =>
	CLOUD_REGIONS.flatMap((region) => ANSWERED.map((s) => ({ params: { region: region.id, scenario: s.id } })));

export const GET: APIRoute = async ({ params }) =>
	Response.json(
		await cloudLiveJson(
			CLOUD_REGIONS.find((r) => r.id === params.region)!,
			params.scenario as Scenario
		)
	);
