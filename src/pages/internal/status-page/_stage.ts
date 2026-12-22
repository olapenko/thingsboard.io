import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * THE STATUS PAGE'S STAGE. The page is not part of this site: a Cloudflare worker serves it as one
 * HTML file and two JSON files. The prototype keeps that shape (`prototypes/status-page/`), and these
 * routes stand in for the worker, so the lab can frame it: the file as it is, with its four absolute
 * addresses pointed here, over a saved copy of the real data moved to now and bent into each state.
 */
const ROOT = join(process.cwd(), 'prototypes/status-page');
export const STAGE = '/internal/status-page/stage';

export const VARIANTS = {
	before: 'before/index.html',
	after: 'index.html',
	outages: 'index.html',
	ranges: 'ranges.html',
	tabs: 'tabs.html',
} as const;
export type Variant = keyof typeof VARIANTS;

/** What the lab puts into a variant's page: styles at the end of its own, scripts just before it starts loading. */
const ADD_ONS: Partial<Record<Variant, string[]>> = {
	after: ['layouts.css'],
	outages: ['layouts.css', 'outages.css', 'outages.js'],
};

/** The incident list's layouts, in the order the lab offers them; the first is the page's default. */
export const INCIDENTS = [
	{ id: 'plain', label: 'No card' },
	{ id: 'separate', label: 'Day sections, separate' },
	{ id: 'joined', label: 'Day sections, joined' },
	{ id: 'card', label: 'One card' },
] as const;

export const SCENARIOS = [
	{ id: 'operational', label: 'Operational' },
	{ id: 'degraded', label: 'Degraded' },
	{ id: 'disruption', label: 'Disruption' },
	{ id: 'unavailable', label: 'Unavailable' },
	{ id: 'no-data', label: 'No data' },
	{ id: 'stale', label: 'Stale' },
	{ id: 'quiet', label: 'No incidents' },
	{ id: 'error', label: 'Load error' },
] as const;
export type Scenario = (typeof SCENARIOS)[number]['id'];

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
	generatedAt: string;
	archiveVersion: string;
	overall: { status: string; color: string };
	protocols: Record<
		string,
		{
			currentStatus: string;
			current: Point;
			latestEndpoints: { isSuccess: boolean; isReporting: boolean; latencyMs: number | null; lastChecked: string }[];
		}
	>;
	components: {
		component: string;
		ready: number;
		total: number;
		isReporting: boolean;
		isOperational: boolean;
		status: string;
		currentStatus: string;
		lastChecked: string;
		current: Point;
	}[];
	incidents: Incident[];
}
interface Archive {
	version: string;
	protocols: Record<string, Point[]>;
	components: Record<string, Point[]>;
	incidents: Incident[];
}

const MINUTE = 60_000;
const PERIOD = 6 * 60 * MINUTE;

const load = async <T>(name: string) => JSON.parse(await readFile(join(ROOT, 'data', name), 'utf8')) as T;
const moved = (iso: string, by: number) => new Date(Date.parse(iso) + by).toISOString();

/** How far the saved history moves: whole 6-hour periods, so its bars stay on the clock. */
const historyShift = (live: Live) => Math.floor((Date.now() - Date.parse(live.generatedAt)) / PERIOD) * PERIOD;
const versionOf = (live: Live, scenario: Scenario) =>
	`${live.archiveVersion}-${historyShift(live) / PERIOD}-${scenario}`;

export async function liveJson(scenario: Scenario): Promise<Live> {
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
			c.isOperational = false;
			c.ready = severity === 'degraded' ? c.total - 1 : 0;
			open(name, 'component');
		}
		live.overall = { status: severity[0].toUpperCase() + severity.slice(1), color: live.overall.color };
	};

	if (scenario === 'degraded') fail('degraded', 4, ['mqtt'], ['tb-js-executor'], true);
	if (scenario === 'disruption') fail('disruption', 1, ['https', 'coap']);
	if (scenario === 'unavailable') fail('unavailable', 14, ['login', 'ws'], ['tb-core']);
	if (scenario === 'no-data') {
		live.protocols.ws.latestEndpoints.forEach((e) => (e.isReporting = false));
		live.components.find((c) => c.component === 'tb-web-report')!.isReporting = false;
	}
	return live;
}

export async function archiveJson(scenario: Scenario): Promise<Archive> {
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
/** Every failure of one outage, however many checks saw it. Its number is given once and never changes. */
interface Outage {
	id: number;
	severity: string;
	startTs: number;
	/** `null` while it is still going on, for the outage and for each failure in it. */
	endTs: number | null;
	incidents: (Omit<Incident, 'endTs'> & { endTs: number | null })[];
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
type Ago<T extends { ts: number }> = Omit<T, 'ts'> & { minutesAgo: number };
interface ReportsFile {
	reports: (Report & { outage: number })[];
	open: Partial<Record<Scenario, Omit<Report, 'updates'> & { updates: Ago<Update>[] }>>;
	maintenance: (Omit<Maintenance, 'startTs' | 'endTs'> & { startsInMinutes: number; minutes: number })[];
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
 * What the worker would have to add: the outages with their numbers, the reports by number, planned maintenance.
 * The reports and the maintenance are MADE UP. Only the `outages` variant reads this.
 */
export async function outagesJson(scenario: Scenario): Promise<{ outages: Outage[]; maintenance: Maintenance[] }> {
	const [saved, live, archive, file] = await Promise.all([
		load<Live>('live.json'),
		liveJson(scenario),
		archiveJson(scenario),
		load<ReportsFile>('reports.json'),
	]);
	const shift = historyShift(saved);
	const now = Date.now();
	const nextHour = Math.ceil(now / (60 * MINUTE)) * 60 * MINUTE;
	const outages = outagesOf(archive.incidents, live.incidents);
	for (const { outage: id, ...report } of file.reports) {
		const outage = outages.find((o) => o.id === id);
		if (outage) outage.report = { ...report, updates: report.updates.map((u) => ({ ...u, ts: u.ts + shift })) };
	}
	const current = outages.find((o) => o.endTs === null);
	const written = file.open[scenario];
	if (current && written) {
		current.report = {
			...written,
			updates: written.updates.map(({ minutesAgo, ...u }) => ({ ...u, ts: now - minutesAgo * MINUTE })),
		};
	}
	return {
		outages,
		maintenance: file.maintenance.map(({ startsInMinutes, minutes, ...m }) => ({
			...m,
			startTs: nextHour + startsInMinutes * MINUTE,
			endTs: nextHour + (startsInMinutes + minutes) * MINUTE,
		})),
	};
}

/** Puts the framed page in the state its query asks for: `?theme=` from the workbench, `?view=` for the tab, `?incidents=` for the list's layout. */
const STATE_SCRIPT = `<script>(function(){var q=new URLSearchParams(location.search),t=q.get("theme"),v=q.get("view"),i=q.get("incidents");if(i)document.documentElement.dataset.incidents=i;if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;if(v&&!location.hash)history.replaceState(null,"","#"+v)})()</script>`;

async function withAddOns(html: string, files: string[] = []): Promise<string> {
	const parts = await Promise.all(files.map((file) => readFile(join(ROOT, file), 'utf8')));
	return parts.reduce((page, part, i) => {
		const before = files[i].endsWith('.css') ? '</style>' : 'loadData();\nsetInterval(loadData';
		const at = page.lastIndexOf(before);
		if (at < 0) throw new Error(`The status page has no "${before}" to put ${files[i]} before`);
		return `${page.slice(0, at)}${part}\n${page.slice(at)}`;
	}, html);
}

export async function stagePage(variant: Variant, scenario: Scenario): Promise<string> {
	const html = await withAddOns(await readFile(join(ROOT, VARIANTS[variant]), 'utf8'), ADD_ONS[variant]);
	const data = `${STAGE}/data/${scenario}`;
	return html
		.replace('"/live.json"', `"${data}/live.json"`)
		.replace('"/archive.json?v="', `"${data}/archive.json?v="`)
		.replace("'/outages.json'", `'${data}/outages.json'`)
		.replace(/"\/favicon\.svg[^"]*"/, '"/favicon.svg"')
		.replaceAll('/fonts/ubuntu-', `${STAGE}/fonts/ubuntu-`)
		.replace('<style>', `${STATE_SCRIPT}\n<style>`);
}

/** The worker's policy today, with the one line the prototype asks for: fonts from its own address. */
export const CSP =
	"default-src 'none'; connect-src 'self'; img-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src 'self'";
