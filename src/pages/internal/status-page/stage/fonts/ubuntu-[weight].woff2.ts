import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const getStaticPaths = () => ['400', '500', '700'].map((weight) => ({ params: { weight } }));

export const GET: APIRoute = async ({ params }) => {
	const file = `node_modules/@fontsource/ubuntu/files/ubuntu-latin-${params.weight}-normal.woff2`;
	return new Response(new Uint8Array(await readFile(join(process.cwd(), file))), {
		headers: { 'content-type': 'font/woff2' },
	});
};
