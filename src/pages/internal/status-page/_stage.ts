import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { CloudRegion, CloudRegionId } from '@util/cloud-regions';

/**
 * THE STATUS PAGE'S STAGE. The page is not part of this site: a Cloudflare worker serves it as one
 * HTML file and two JSON files. The prototype keeps that shape (`prototypes/status-page/`), and these
 * routes stand in for the worker, so the lab can frame it: the file as it is, with its four absolute
 * addresses pointed here, over a saved copy of the real data moved to now and bent into each state.
 */
const ROOT = join(process.cwd(), 'prototypes/status-page');
export const STAGE = '/internal/status-page/stage';

export const VARIANTS = {
	after: 'index.html',
	checks: 'index.html',
	updates: 'index.html',
} as const;
export type Variant = keyof typeof VARIANTS;

/** Every state to look at, under what a reader would look for. The lab and the shared artifact list them the same way. */
export const SCENARIOS = [
	{ id: 'operational', label: 'Normal day', group: 'Working' },
	{ id: 'quiet', label: 'No incidents in 90 days', group: 'Working' },
	{ id: 'degraded', label: 'Degraded', group: 'Outages' },
	{ id: 'disruption', label: 'Disruption', group: 'Outages' },
	{ id: 'unavailable', label: 'Unavailable', group: 'Outages' },
	{ id: 'mixed', label: 'Several problems at once', group: 'Outages' },
	{ id: 'all-down', label: 'Everything down', group: 'Outages' },
	{ id: 'by-hand', label: 'Added by the team', group: 'Outages' },
	{ id: 'planned', label: 'Maintenance planned', group: 'Maintenance' },
	{ id: 'maintenance', label: 'Maintenance now', group: 'Maintenance' },
	{ id: 'no-data', label: 'Some checks silent', group: 'Status page trouble' },
	{ id: 'stale', label: 'Old data', group: 'Status page trouble' },
	{ id: 'loading', label: 'Loading', group: 'Status page trouble' },
	{ id: 'error', label: 'Status can’t load', group: 'Status page trouble' },
] as const;
export type Scenario = (typeof SCENARIOS)[number]['id'];
export const SCENARIO_GROUPS = Object.entries(Object.groupBy(SCENARIOS, (s) => s.group));
/** The states with an answer. While loading nothing is asked for, and a failed load finds no file. */
export const ANSWERED = SCENARIOS.filter((s) => s.id !== 'loading' && s.id !== 'error');
/**
 * ThingsBoard Cloud has a state more. A state is North America's and Europe is fine, but in this one it is the other way
 * round, to see from one region that the other is down.
 */
export const EUROPE_DOWN = { id: 'europe-down', label: 'Europe is down' } as const;
/** Its group in the lists of states, which only ThingsBoard Cloud's have. */
export const CLOUD_GROUP = ['The other region', [EUROPE_DOWN]] as const;
export type CloudScenario = Scenario | typeof EUROPE_DOWN.id;
export const regionScenario = (region: CloudRegionId, scenario: CloudScenario): Scenario => {
	if (scenario === EUROPE_DOWN.id) return region === 'eu' ? 'unavailable' : 'operational';
	return region === 'eu' ? 'operational' : scenario;
};
const ASKING = '\nloadData();\nsetInterval(loadData, 30000);\n';

interface Point {
	timestamp: string;
	periodHours: number;
	status: string;
	successPercentage: number | null;
	sampleCount: number;
	successTotal: number | null;
}
interface Incident {
	check: string;
	source: 'probe' | 'component';
	startTs: number;
	endTs: number;
	severity: string;
}
interface Live {
	cluster?: string;
	generatedAt: string;
	archiveVersion: string;
	overall: { status: string; color: string };
	protocols: Record<
		string,
		{
			currentStatus: string;
			current: Point;
			latestEndpoints: {
				endpoint: string;
				cluster?: string;
				isSuccess: boolean;
				isReporting: boolean;
				latencyMs: number | null;
				lastChecked: string;
			}[];
		}
	>;
	components: {
		component: string;
		ready?: number;
		total?: number;
		isReporting: boolean;
		isOperational: boolean;
		status: string;
		currentStatus: string;
		lastChecked: string;
		current: Point;
	}[];
	incidents: Incident[];
	/** The ones still going on, and the work under way or still to come. The worker has neither today. */
	outages?: Outage[];
	maintenance?: Maintenance[];
}
interface Archive {
	version: string;
	protocols: Record<string, Point[]>;
	components: Record<string, Point[]>;
	incidents: Incident[];
	/** The finished ones. */
	outages?: Outage[];
	maintenance?: Maintenance[];
}

const MINUTE = 60_000;
const PERIOD = 6 * 60 * MINUTE;

const load = async <T>(name: string) => JSON.parse(await readFile(join(ROOT, 'data', name), 'utf8')) as T;
const moved = (iso: string, by: number) => new Date(Date.parse(iso) + by).toISOString();

/** How far the saved history moves: whole 6-hour periods, so its bars stay on the clock. */
const historyShift = (live: Live) => Math.floor((Date.now() - Date.parse(live.generatedAt)) / PERIOD) * PERIOD;
const versionOf = (live: Live, scenario: Scenario) =>
	`${live.archiveVersion}-${historyShift(live) / PERIOD}-${scenario}`;

/** The worker's answer as it is today, without outages. */
export async function checksLiveJson(scenario: Scenario): Promise<Live> {
	const live = await load<Live>('live.json');
	const version = versionOf(live, scenario);
	const shift = historyShift(live);
	const now = Date.now();
	// Over ten minutes old is what the page itself calls stale.
	const checked = new Date(scenario === 'stale' ? now - 25 * MINUTE : now).toISOString();

	live.archiveVersion = version;
	live.generatedAt = checked;
	for (const p of Object.values(live.protocols)) {
		p.current.timestamp = moved(p.current.timestamp, shift);
		p.latestEndpoints.forEach((e) => (e.lastChecked = checked));
	}
	for (const c of live.components) {
		c.current.timestamp = moved(c.current.timestamp, shift);
		c.lastChecked = checked;
	}

	const fail = (severity: string, minutes: number, checks: string[], components: string[] = [], firstOnly = false) => {
		const open = (check: string, source: Incident['source']) =>
			live.incidents.push({ check, source, startTs: now - minutes * MINUTE, endTs: now, severity });
		for (const name of checks) {
			const p = live.protocols[name];
			p.currentStatus = p.current.status = severity;
			p.current.successPercentage = 96;
			p.current.successTotal = 96 * p.current.sampleCount;
			p.latestEndpoints.forEach((e, i) => {
				if (firstOnly && i > 0) return;
				e.isSuccess = false;
				e.latencyMs = null;
			});
			open(name, 'probe');
		}
		for (const name of components) {
			const c = live.components.find((x) => x.component === name)!;
			c.status = c.currentStatus = c.current.status = severity;
			c.current.successPercentage = 96;
			c.current.successTotal = 96 * c.current.sampleCount;
			c.isOperational = false;
			c.ready = severity === 'degraded' ? c.total! - 1 : 0;
			open(name, 'component');
		}
		live.overall = { status: severity[0].toUpperCase() + severity.slice(1), color: live.overall.color };
	};

	if (scenario === 'degraded') fail('degraded', 4, ['mqtt'], ['tb-js-executor'], true);
	if (scenario === 'disruption') fail('disruption', 1, ['https', 'coap']);
	if (scenario === 'unavailable') fail('unavailable', 14, ['login', 'ws'], ['tb-core']);
	if (scenario === 'mixed') {
		fail('degraded', 9, ['mqtt'], ['tb-js-executor'], true);
		fail('disruption', 2, ['coap']);
		fail('unavailable', 22, ['login'], ['tb-web-report']);
	}
	if (scenario === 'all-down')
		fail(
			'unavailable',
			17,
			Object.keys(live.protocols),
			live.components.map((c) => c.component)
		);
	// The update takes the core down, and what needs it goes with it.
	if (scenario === 'maintenance') fail('unavailable', 6, ['login', 'ws', 'mqtt'], ['tb-core']);
	if (scenario === 'no-data') {
		live.protocols.ws.latestEndpoints.forEach((e) => (e.isReporting = false));
		live.components.find((c) => c.component === 'tb-web-report')!.isReporting = false;
	}
	return live;
}

export async function checksArchiveJson(scenario: Scenario): Promise<Archive> {
	const [live, archive] = await Promise.all([load<Live>('live.json'), load<Archive>('archive.json')]);
	const shift = historyShift(live);
	archive.version = versionOf(live, scenario);
	for (const set of [archive.protocols, archive.components]) {
		for (const points of Object.values(set)) points.forEach((p) => (p.timestamp = moved(p.timestamp, shift)));
	}
	archive.incidents =
		scenario === 'quiet'
			? []
			: archive.incidents.map((i) => ({ ...i, startTs: i.startTs + shift, endTs: i.endTs + shift }));
	return archive;
}

interface Update {
	ts: number;
	status: 'investigating' | 'identified' | 'monitoring' | 'resolved';
	text: string;
}
/** What a person adds to an outage. */
interface Report {
	title: string;
	impact: string | null;
	cause: string | null;
	followUp: string | null;
	updates: Update[];
}
/** One outage: every failure that belongs to it, or none if only a person noticed. Its number is given once and stays. */
interface Outage {
	id: number;
	severity: string;
	startTs: number;
	/** `null` while it is still going on, for the outage and for each failure in it. */
	endTs: number | null;
	incidents: (Omit<Incident, 'endTs'> & { endTs: number | null })[];
	/** The services a person named. */
	checks?: Pick<Incident, 'check' | 'source'>[];
	report: Report | null;
}
interface Maintenance {
	id: string;
	title: string;
	startTs: number;
	endTs: number;
	checks: Pick<Incident, 'check' | 'source'>[];
	text: string;
}
type Written = Report & Required<Pick<Outage, 'severity' | 'checks'>>;
type Started<T extends { updates: Update[] }> = Omit<T, 'updates'> & {
	updates: (Omit<Update, 'ts'> & { minutesAgo: number })[];
};
interface ReportsFile {
	reports: (Report & { outage: number })[];
	byHand: (Written & { startTs: number; endTs: number })[];
	open: Partial<Record<Exclude<Scenario, 'by-hand'>, Started<Report>>> & {
		'by-hand': Started<Written> & { minutesAgo: number };
	};
	maintenance: {
		past: Maintenance[];
		planned: Omit<Maintenance, 'startTs' | 'endTs'> & { startsInMinutes: number; minutes: number };
	};
}

/** Failures this close together are one outage. The closest two that are really apart are 12 minutes from each other. */
const OUTAGE_GAP = 5 * MINUTE;
const SEVERITIES = ['degraded', 'disruption', 'unavailable'];

function outagesOf(closed: Incident[], open: Incident[]): Outage[] {
	const groups: { endTs: number; incidents: Incident[] }[] = [];
	for (const incident of [...closed, ...open].sort((a, b) => a.startTs - b.startTs)) {
		const last = groups.at(-1);
		if (last && incident.startTs <= last.endTs + OUTAGE_GAP) {
			last.incidents.push(incident);
			last.endTs = Math.max(last.endTs, incident.endTs);
		} else groups.push({ endTs: incident.endTs, incidents: [incident] });
	}
	return groups.map(({ endTs, incidents }, i) => ({
		id: i + 1,
		severity: SEVERITIES[Math.max(...incidents.map((x) => SEVERITIES.indexOf(x.severity)))],
		startTs: incidents[0].startTs,
		endTs: incidents.some((x) => open.includes(x)) ? null : endTs,
		incidents: incidents.map((x) => (open.includes(x) ? { ...x, endTs: null } : x)),
		report: null,
	}));
}

/**
 * What the worker would have to add: the outages with their numbers, the reports, planned maintenance. The reports and
 * the maintenance are MADE UP. An incident written by hand takes in the automatic ones of the same time, so that nothing
 * is listed twice.
 */
async function written(scenario: Scenario) {
	const [saved, live, archive, file] = await Promise.all([
		load<Live>('live.json'),
		checksLiveJson(scenario),
		checksArchiveJson(scenario),
		load<ReportsFile>('reports.json'),
	]);
	const shift = historyShift(saved);
	const now = Date.now();
	const thisHour = Math.floor(now / (60 * MINUTE)) * 60 * MINUTE;
	const ago = ({ minutesAgo, ...u }: Started<Report>['updates'][number]): Update => ({
		...u,
		ts: Math.floor(now / MINUTE - minutesAgo) * MINUTE,
	});

	let closed = outagesOf(archive.incidents, []);
	let id = closed.length;
	for (const { outage: id, ...report } of file.reports) {
		const outage = closed.find((o) => o.id === id);
		if (outage) outage.report = { ...report, updates: report.updates.map((u) => ({ ...u, ts: u.ts + shift })) };
	}
	if (scenario !== 'quiet')
		for (const { severity, checks, startTs, endTs, updates, ...report } of file.byHand) {
			const from = startTs + shift;
			const to = endTs + shift;
			const within = closed.filter((o) => o.startTs <= to && o.endTs! >= from);
			closed = closed.filter((o) => !within.includes(o));
			closed.push({
				id: ++id,
				severity,
				startTs: from,
				endTs: to,
				checks,
				incidents: within.flatMap((o) => o.incidents),
				report: { ...report, updates: updates.map((u) => ({ ...u, ts: u.ts + shift })) },
			});
		}

	const { planned, past } = file.maintenance;
	const { startsInMinutes, minutes, ...work } = planned;
	const maintenance: Maintenance[] =
		scenario === 'planned'
			? [
					{
						...work,
						startTs: thisHour + startsInMinutes * MINUTE,
						endTs: thisHour + (startsInMinutes + minutes) * MINUTE,
					},
				]
			: scenario === 'maintenance'
				? [{ ...work, startTs: thisHour, endTs: thisHour + 120 * MINUTE }]
				: [];

	// What goes down during planned work belongs to the work and is no outage.
	const open = scenario === 'maintenance' ? [] : outagesOf([], live.incidents);
	for (const outage of open) outage.id = ++id;
	const story = scenario === 'by-hand' ? undefined : file.open[scenario];
	if (open[0] && story) open[0].report = { ...story, updates: story.updates.map(ago) };
	if (scenario === 'by-hand') {
		const { severity, checks, minutesAgo, updates, ...report } = file.open['by-hand'];
		open.push({
			id: id + 1,
			severity,
			startTs: Math.floor(now / MINUTE - minutesAgo) * MINUTE,
			endTs: null,
			checks,
			incidents: [],
			report: { ...report, updates: updates.map(ago) },
		});
	}
	return {
		live: { ...live, outages: open, maintenance },
		archive: {
			...archive,
			outages: closed,
			maintenance:
				scenario === 'quiet' ? [] : past.map((m) => ({ ...m, startTs: m.startTs + shift, endTs: m.endTs + shift })),
		},
	};
}

export const liveJson = async (scenario: Scenario): Promise<Live> => (await written(scenario)).live;
export const archiveJson = async (scenario: Scenario): Promise<Archive> => (await written(scenario)).archive;

/** The button is far down the page: this tells the lab it is there, and the lab scrolls to it when the switch was just turned on. */
const SAY_UPDATES = `<script>(function(){var seen=new MutationObserver(function(){if(!document.querySelector(".updates-open"))return;seen.disconnect();parent.postMessage("updates-ready",location.origin)});seen.observe(document.getElementById("app"),{childList:true})})()</script>`;

/** Puts the framed page in the theme the workbench asks for in its query. */
const THEME_SCRIPT = `<script>(function(){var t=new URLSearchParams(location.search).get("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;})()</script>`;

/**
 * What ThingsBoard Cloud's checks reach, one list per region. PLACEHOLDER: nobody has told us what is measured for Cloud,
 * or whether anything is. The host names are the ones our docs give to customers (`src/data/hosts.ts`, and `int.` in the
 * CoAP integration guide), so a public page can show them. Which check uses which of them is our guess.
 */
const CLOUD_ENDPOINTS: Record<string, (host: string) => string[]> = {
	login: (host) => [`${host}:443/api/auth/login`],
	ws: (host) => [`${host}:443`],
	mqtt: (host) => [`mqtt.${host}:1883`, `mqtt.${host}:8883`],
	https: (host) => [`${host}:443`],
	coap: (host) => [`coap.${host}:5683`],
	ihttp: (host) => [`${host}:443`],
	icoap: (host) => [`int.${host}:5683`],
};

/**
 * `live.json` for the public page. Anyone can open the file itself, so what the page must not show is not in it: no IP
 * addresses, no cluster name and no numbers of replicas. The measurements are still the QA instance's, not Cloud's.
 */
export async function cloudLiveJson(region: CloudRegion, scenario: Scenario): Promise<Live> {
	const live = await liveJson(scenario);
	delete live.cluster;
	for (const [name, p] of Object.entries(live.protocols)) {
		const checks = p.latestEndpoints;
		p.latestEndpoints = CLOUD_ENDPOINTS[name](region.host).map((endpoint, i) => {
			const check = { ...(checks[i] ?? checks[0]), endpoint };
			delete check.cluster;
			return check;
		});
	}
	for (const c of live.components) {
		delete c.ready;
		delete c.total;
	}
	return live;
}

export async function stagePage(variant: Variant, scenario: Scenario): Promise<string> {
	let html = await readFile(join(ROOT, VARIANTS[variant]), 'utf8');
	if (scenario === 'loading') html = html.replace(ASKING, '\n');
	if (variant === 'updates')
		html = html
			.replace('var FLAGS = { updates: false }', 'var FLAGS = { updates: true }')
			.replace('</body>', `${SAY_UPDATES}\n</body>`);
	// "One line per check" is the same file, with the worker's answers as they are today.
	const data = `${STAGE}/data/${variant === 'checks' ? 'checks/' : ''}${scenario}`;
	return html
		.replace('"/live.json"', `"${data}/live.json"`)
		.replace('"/archive.json?v="', `"${data}/archive.json?v="`)
		.replace(/"\/favicon\.svg[^"]*"/, '"/favicon.svg"')
		.replaceAll('/fonts/ubuntu-', `${STAGE}/fonts/ubuntu-`)
		.replace('<style>', `${THEME_SCRIPT}\n<style>`);
}

/**
 * THE SAME PAGE INSIDE THE SITE, for ThingsBoard Cloud: what `stage/cloud/` puts between the site's bar and footer. The
 * bar, the footer and the theme switch are the site's, so the file's own header and footer stay out, and its styles are
 * held to its content (`.status`) and to its tooltip, which stands on <body> and gets a wrapper there: a scoped rule does
 * not reach the element its scope starts at. The tooltip also has to keep clear of the site's bar, which stays on screen.
 */
export async function cloudParts(
	region: CloudRegion,
	other: CloudRegion,
	picked: CloudScenario
): Promise<{ css: string; content: string; script: string }> {
	const [html, regions] = await Promise.all(
		[VARIANTS.after, 'regions.js'].map((file) => readFile(join(ROOT, file), 'utf8'))
	);
	const scenario = regionScenario(region.id, picked);
	const live = (of: CloudRegion) => `${STAGE}/data/cloud/${of.id}/${regionScenario(of.id, picked)}/live.json`;
	const between = (from: string, to: string) => {
		const start = html.indexOf(from);
		const end = html.indexOf(to, start);
		if (start < 0 || end < 0) throw new Error(`The status page has no "${start < 0 ? from : to}"`);
		return html.slice(start, end);
	};
	const swap = (text: string, from: string | RegExp, to: string) => {
		const next = text.replace(from, to);
		if (next === text) throw new Error(`The status page has no ${from}`);
		return next;
	};

	let css = between('<style>', '</style>').slice('<style>'.length);
	css = swap(css, /^ *@font-face.*\n/gm, '');
	css = swap(css, '  :root {', '  :scope {');
	css = swap(css, '  :root[data-theme="dark"] {', '  :root[data-theme="dark"] :scope {');
	css = swap(css, /:root\[data-theme="dark"\] (?=\.)/g, ':root[data-theme="dark"] :scope ');
	css = swap(css, /^ {2}body \{.*$/m, '  :scope { color:var(--text); font:400 16px/1.5 var(--font); }');

	const data = `${STAGE}/data/${scenario}`;
	let script = between('<script>\nvar SEVERITY', '</script>').slice('<script>'.length);
	// Its theme switch goes with its footer.
	script = swap(script, /\/\/ System is what a reader has[\s\S]*?(?=\/\/ The rows change shape)/, '');
	if (scenario === 'loading') script = swap(script, ASKING, '\n');
	script = swap(script, '"/live.json"', `"${live(region)}"`);
	script = swap(script, '"/archive.json?v="', `"${data}/archive.json?v="`);

	script = swap(
		script,
		'document.body.appendChild(el("div", { className: "tip"',
		'document.body.appendChild(el("div", { className: "status-tip" })).appendChild(el("div", { className: "tip"'
	);

	script = swap(
		script,
		'document.body.appendChild(reportWindow)',
		'document.body.appendChild(el("div", { className: "status-tip" })).appendChild(reportWindow)'
	);

	script = swap(
		script,
		'if (top < 8)',
		'if (top < document.querySelector("header").getBoundingClientRect().bottom + 8)'
	);

	script += swap(regions, /(?<=var OTHER_REGION = ).*(?=;)/, JSON.stringify({ id: other.id, url: live(other) }));

	return {
		css: `@scope (.status, .status-tip) {${css}}`,
		content: between('<section id="overall"', '</main>'),
		script: `(function () {${script}})();`,
	};
}

/** The worker's policy today, with the one line the prototype asks for: fonts from its own address. */
export const CSP =
	"default-src 'none'; connect-src 'self'; img-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src 'self'";
