/**
 * The status page's two versions as a claude.ai artifact: a summary (index.html) and each version in every state the
 * lab has, picked from a list at the bottom. The pages come from the lab's dev server and go to site/ with the scripts, styles, pictures and data they
 * need. The lab around them, the analytics, the chat, the search and the cookie banner stay behind.
 *
 * Usage, with the dev server running (STATUS_BASE names it, http://localhost:4367 by default):
 *     node scripts/status-page-artifact/capture.mjs
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ANSWERED, SCENARIOS } from '../../src/pages/internal/status-page/_stage.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const OUT = join(HERE, 'site');
const BASE = process.env.STATUS_BASE ?? 'http://localhost:4367';
const STAGE = '/internal/status-page/stage';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FONTS =
	'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Ubuntu:ital,wght@0,300;0,400;0,500;0,700;1,400&family=Ubuntu+Mono:wght@400;700&display=swap">';

const require = createRequire(join(ROOT, 'package.json'));
const pnpm = (name) =>
	require(
		join(
			ROOT,
			'node_modules/.pnpm',
			readdirSync(join(ROOT, 'node_modules/.pnpm'))
				.filter((d) => d.startsWith(`${name}@`))
				.sort()
				.at(-1),
			'node_modules',
			name
		)
	);
const { parse, serialize } = pnpm('parse5');
const { build } = pnpm('esbuild');
const sharp = pnpm('sharp');

rmSync(OUT, { recursive: true, force: true });
for (const dir of ['assets', 'css', 'js', 'data']) mkdirSync(join(OUT, dir), { recursive: true });
const write = (name, body) => writeFileSync(join(OUT, name), body);
const hash = (body) => createHash('sha1').update(body).digest('hex').slice(0, 10);
const must = (text, from, to) => {
	const next = text.replaceAll(from, to);
	if (next === text) throw new Error(`Nothing to replace: ${from}`);
	return next;
};
/** claude.ai sets data-theme on the page's root. The pages have a switch of their own, so theirs goes by another name. */
const ownTheme = (text) =>
	text
		.replaceAll('[data-theme', '[data-tb-theme')
		.replaceAll('dataset.theme', 'dataset.tbTheme')
		.replace(/(["'])data-theme\1/g, '$1data-tb-theme$1');

async function get(path) {
	const res = await fetch(BASE + path);
	if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
	return res;
}
const EXT = { 'image/svg+xml': 'svg', 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg' };
const assets = new Map();
async function asset(url) {
	if (!assets.has(url)) {
		const res = await get(url);
		const body = Buffer.from(await res.arrayBuffer());
		const ext = EXT[res.headers.get('content-type')?.split(';')[0]];
		if (!ext) throw new Error(`${url} is not a picture`);
		const name = `assets/${hash(body)}.${ext}`;
		write(name, body);
		assets.set(url, name);
	}
	return assets.get(url);
}

const attr = (node, name) => node.attrs?.find((a) => a.name === name)?.value;
const has = (node, name) => (attr(node, 'class') ?? '').split(/\s+/).includes(name);
const text = (node) => node.childNodes.map((c) => c.value ?? '').join('');
function* walk(node) {
	for (const child of node.childNodes ?? []) {
		yield child;
		yield* walk(child);
	}
	if (node.content) yield* walk(node.content);
}
const setAttr = (node, name, value) => {
	const found = node.attrs.find((a) => a.name === name);
	if (found) found.value = value;
	else node.attrs.push({ name, value });
};

/** The list at the bottom: the lab's states, under what a reader would look for. */
const GROUPS = [
	['Working', { operational: 'Normal day', quiet: 'No incidents in 90 days' }],
	[
		'Outages',
		{
			degraded: 'Degraded',
			disruption: 'Disruption',
			unavailable: 'Unavailable',
			mixed: 'Several problems at once',
			'all-down': 'Everything down',
			'by-hand': 'Added by the team',
		},
	],
	['Maintenance', { planned: 'Maintenance planned', maintenance: 'Maintenance now' }],
	[
		'Status page trouble',
		{ 'no-data': 'Some checks silent', stale: 'Old data', loading: 'Loading', error: 'Status can’t load' },
	],
];
const STATES = GROUPS.flatMap(([, states]) => Object.keys(states));
if (
	STATES.toSorted().join() !==
	SCENARIOS.map((s) => s.id)
		.toSorted()
		.join()
)
	throw new Error('The list at the bottom and the lab no longer have the same states');
const strip = `<nav class="preview" aria-label="Preview"><a href="index.html">Summary</a><select id="preview-state" aria-label="State to show" autocomplete="off">${GROUPS.map(
	([name, states]) =>
		`<optgroup label="${name}">${Object.entries(states)
			.map(([id, label]) => `<option value="${id}">${label}</option>`)
			.join('')}</optgroup>`
).join('')}</select></nav>`;
const search = (words) => `<meta name="claude:search" content="${words}">`;

// Or "Loading" would turn into "could not be loaded" while somebody looks at it.
const PATIENCE = ['FETCH_TIMEOUT_MS = 15000', 'FETCH_TIMEOUT_MS = window.previewTimeout'];

/* Private Cloud: the page as it is, with its addresses pointed at the snapshot. */
{
	let page = await (await get(`${STAGE}/after/operational.html`)).text();
	page = must(page, `"${STAGE}/data/operational/live.json"`, '"data/live.json"');
	page = must(page, `"${STAGE}/data/operational/archive.json?v="`, '"data/archive.json?v="');
	page = must(page, ...PATIENCE);
	page = page
		.replace(/^ *@font-face.*\n/gm, '')
		.replace(/<link rel="icon"[^>]*>\n?/, '')
		.replace(/<script>\(function\(\)\{var q=new URLSearchParams[\s\S]*?<\/script>\n?/, '');
	page = ownTheme(page).replace('data-theme="light"', 'data-tb-theme="light"');
	write(
		'private.html',
		page
			.replace('<html ', '<html data-page="private" ')
			.replace(
				'</title>',
				`</title>\n${search('A status page for one Private Cloud customer: overall status, 90 days of uptime bars for each service, and a list of incidents. A design preview with sample data.')}\n${FONTS}`
			)
			.replace('</head>', '<link rel="stylesheet" href="css/shell.css">\n<script src="js/data.js"></script>\n</head>')
			.replace('</body>', `${strip}\n</body>`)
	);
}

/* ThingsBoard Cloud: a page of the site, so what is left out is taken out of the parsed page. */
const DROP = (node) =>
	node.nodeName === '#comment' ||
	['noscript', 'search-button', 'site-search', 'link', 'meta'].includes(node.nodeName) ||
	attr(node, 'id') === 'cookie-consent' ||
	attr(node, 'data-cc') === 'show-preferences' ||
	has(node, 'inav-root') ||
	(node.nodeName === 'script' &&
		!/StarlightThemeProvider = |querySelector\('header\.header'\)|var SEVERITY/.test(text(node)));
const OURS = `${STAGE}/cloud/us/operational/`;
let cloudCss = '';
for (const region of [
	{ id: 'us', file: 'cloud', other: 'cloud-europe' },
	{ id: 'eu', file: 'cloud-europe', other: 'cloud' },
]) {
	const doc = parse(await (await get(`${STAGE}/cloud/${region.id}/operational/`)).text());
	const css = [];
	const prune = (node) => {
		if (node.content) prune(node.content);
		node.childNodes = (node.childNodes ?? []).filter((child) => {
			if (child.nodeName === 'style') {
				if (!/\/pages\/internal\/_/.test(attr(child, 'data-vite-dev-id') ?? '')) css.push(text(child));
				return false;
			}
			if (DROP(child)) return false;
			prune(child);
			return true;
		});
	};
	prune(doc);
	for (const node of walk(doc)) {
		if (!node.attrs) continue;
		for (const a of node.attrs) {
			if (a.name === 'data-theme') a.name = 'data-tb-theme';
			if (a.name === 'src' && a.value.startsWith('/')) a.value = await asset(a.value);
			if (a.name !== 'href' || !a.value.startsWith('/')) continue;
			if (node.nodeName === 'use') {
				const [path, id] = a.value.split('#');
				a.value = `${await asset(path)}#${id}`;
			} else if (a.value === OURS) a.value = 'cloud.html';
			else {
				a.value = `https://thingsboard.io${a.value}`;
				setAttr(node, 'target', '_blank');
				setAttr(node, 'rel', 'noopener');
				break;
			}
		}
		if (node.nodeName === 'script') {
			const child = node.childNodes[0];
			if (child.value.includes('var SEVERITY')) child.value = must(child.value, ...PATIENCE);
			child.value = ownTheme(child.value)
				.replace(/"[^"]*\/data\/cloud\/\w+\/operational\/live\.json"/, '"data/live.json"')
				.replace(/"[^"]*\/data\/operational\/archive\.json\?v="/, '"data/archive.json?v="');
		}
	}

	let sheet = ownTheme(css.join('\n'))
		.replace(/@charset[^;]*;/g, '')
		// What the dev server leaves of a stylesheet that is only an address.
		.replace(/^export default "[^"]*";?$/gm, '')
		.replace(/@font-face\s*\{[^}]*\}/g, '');
	for (const [whole, url] of [...sheet.matchAll(/url\(["']?(\/[^/)"'][^)"']*)["']?\)/g)])
		sheet = sheet.replace(whole, `url("../${await asset(url)}")`);
	if (cloudCss && cloudCss !== sheet) throw new Error('The two regions no longer share their styles');
	cloudCss = sheet;

	const page = serialize(doc);
	write(
		`${region.file}.html`,
		page
			.replace('<html ', `<html data-page="${region.file}" `)
			.replace(
				/<head>[\s\S]*?<title>[\s\S]*?<\/title>/,
				(head) =>
					`<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ThingsBoard Cloud status</title>\n${search('A public status page for ThingsBoard Cloud: overall status, a switch between North America and Europe, 90 days of uptime bars for each service, and a list of incidents. A design preview with sample data.')}\n${FONTS}\n<link rel="stylesheet" href="css/cloud.css">\n<link rel="stylesheet" href="css/shell.css">\n${head.replace(/<head>|<title>[\s\S]*<\/title>/g, '')}<script src="js/data.js"></script>`
			)
			.replace('class="cloud-head', `data-other="${region.other}.html" class="cloud-head`)
			.replace('</body>', `${strip}\n<script type="module" src="js/cloud.js"></script>\n</body>`)
	);
}
write('css/cloud.css', cloudCss);
write('css/shell.css', readFileSync(join(HERE, 'shell.css')));
write('js/data.js', readFileSync(join(HERE, 'data.js')));

/* Every state as the lab answers it, one file per page, and the two times data.js needs to move them up to now. */
{
	const taken = Date.now();
	for (const [page, folder] of [
		['private', ''],
		['cloud', 'cloud/us/'],
		['cloud-europe', 'cloud/eu/'],
	]) {
		const states = {};
		for (const { id } of ANSWERED) states[id] = await (await get(`${STAGE}/data/${folder}${id}/live.json`)).json();
		write(`data/states-${page}.json`, JSON.stringify({ taken, states }));
	}
	write('data/archive.json', JSON.stringify(await (await get(`${STAGE}/data/operational/archive.json`)).json()));
}

const bundle = await build({
	entryPoints: [join(HERE, 'cloud.js')],
	bundle: true,
	format: 'esm',
	target: 'es2022',
	write: false,
	tsconfig: join(ROOT, 'tsconfig.json'),
	logLevel: 'warning',
	// Their styles are in the page's own.
	loader: { '.css': 'empty' },
	plugins: [
		{
			name: 'component-scripts',
			setup(b) {
				b.onResolve({ filter: /^site:/ }, ({ path }) => ({ path: path.slice(5), namespace: 'site' }));
				b.onLoad({ filter: /.*/, namespace: 'site' }, ({ path }) => {
					const file = join(ROOT, 'src/components', path);
					const script = readFileSync(file, 'utf8').match(/^<script>\n([\s\S]*?)^<\/script>/m);
					if (!script) throw new Error(`No <script> in ${path}`);
					return { contents: script[1], loader: 'ts', resolveDir: dirname(file) };
				});
			},
		},
	],
});
write('js/cloud.js', ownTheme(bundle.outputFiles[0].text));

/* The summary, with a picture of each version. */
const TYPES = {
	'.html': 'text/html',
	'.css': 'text/css',
	'.js': 'text/javascript',
	'.json': 'application/json',
	'.svg': 'image/svg+xml',
};
const server = createServer((req, res) => {
	try {
		const name = decodeURIComponent(req.url.split('?')[0]).slice(1);
		let body = readFileSync(join(OUT, name));
		if (name.endsWith('.html'))
			body = String(body).replace('</head>', '<style>.preview{display:none!important}</style></head>');
		res.writeHead(200, { 'content-type': TYPES[extname(name)] ?? 'application/octet-stream' }).end(body);
	} catch {
		res.writeHead(404).end();
	}
});
await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
const profile = mkdtempSync(join(tmpdir(), 'status-shots-'));
const { execFile } = await import('node:child_process');
for (const [page, name] of [
	['private.html#unavailable', 'private'],
	['cloud.html#operational', 'cloud'],
]) {
	const png = join(profile, `${name}.png`);
	await new Promise((done, fail) =>
		execFile(
			CHROME,
			[
				'--headless=new',
				'--hide-scrollbars',
				'--force-device-scale-factor=2',
				'--window-size=1280,960',
				'--virtual-time-budget=6000',
				'--blink-settings=preferredColorScheme=1',
				`--user-data-dir=${join(profile, name)}`,
				`--screenshot=${png}`,
				`http://127.0.0.1:${server.address().port}/${page}`,
			],
			{ timeout: 40000 },
			(error) => (error ? fail(error) : done())
		)
	);
	write(`assets/${name}.webp`, await sharp(png).resize(1400).webp({ quality: 86 }).toBuffer());
}
server.close();
rmSync(profile, { recursive: true, force: true });
write('index.html', readFileSync(join(HERE, 'summary.html')));

/* Nothing of this machine, the lab or a real server may be in what gets published. */
const files = execFileSync('find', [OUT, '-type', 'f'], { encoding: 'utf8' }).trim().split('\n');
for (const file of files.filter((f) => /\.(html|css|js|json|svg)$/.test(f))) {
	const bad = readFileSync(file, 'utf8').match(/\/Users\/|localhost|\/internal\/|\.pnpm|iot-private\.(?!example)/);
	if (bad) throw new Error(`${file} still has "${bad[0]}"`);
	const inside =
		/cloud/.test(file) && readFileSync(file, 'utf8').match(/203\.0\.113|iot-private|"(cluster|total|ready)":/);
	if (inside) throw new Error(`${file} is public and has "${inside[0]}"`);
}
console.log(`${files.length} files in ${OUT}`);
