/* global document, history, location, window */
/**
 * Stands in for the server. The page asks for data/live.json and data/archive.json; this answers with the state picked
 * in the list at the bottom, moved up to now, or the page would call the data stale ten minutes after it was saved.
 *
 * The states are the lab's own answers, saved by `capture.mjs` in data/states.json. The picked one is in the address
 * (private.html#mixed), and each page keeps its own: North America can be down while Europe is fine.
 */
(function () {
	const PERIOD = 6 * 3600000;
	const KEY = `status-preview:${document.documentElement.dataset.page}`;
	const load = window.fetch.bind(window);
	const saved = {};
	const read = (name) =>
		(saved[name] ??= load(`data/${name}.json`)
			.then((res) => {
				if (!res.ok) throw new Error(`HTTP ${res.status}`);
				return res.text();
			})
			.catch((error) => {
				delete saved[name];
				throw error;
			}));

	const remembered = () => {
		try {
			return sessionStorage.getItem(KEY);
		} catch {
			return null;
		}
	};
	const remember = (state) => {
		try {
			sessionStorage.setItem(KEY, state);
		} catch {
			/* the address still has it */
		}
	};
	const inAddress = /^#(?!service-)([a-z-]+)$/.exec(location.hash)?.[1];
	let state = inAddress ?? remembered() ?? 'operational';

	/** Moves every time in a saved answer. The bars' own go by whole 6-hour periods, so that they stay on the clock. */
	const moved = (value, key, by, bars) => {
		if (Array.isArray(value)) return value.map((v) => moved(v, key, by, bars));
		if (value && typeof value === 'object')
			return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, moved(v, k, by, bars)]));
		if (key === 'timestamp') return new Date(Date.parse(value) + bars).toISOString();
		if (key === 'generatedAt' || key === 'lastChecked') return new Date(Date.parse(value) + by).toISOString();
		return key === 'startTs' || key === 'endTs' ? value + by : value;
	};

	window.fetch = async function (url, options) {
		const name = /^data\/(live|archive)\.json/.exec(String(url))?.[1];
		if (!name) return load(url, options);
		if (state === 'error') return new Response('', { status: 503 });
		const { source, taken, states } = JSON.parse(await read('states'));
		const periods = (at) => Math.floor((at - source) / PERIOD) * PERIOD;
		const now = Date.now();
		const version = `${periods(now) / PERIOD}-${state}`;
		if (name === 'live') {
			const live = moved(states[state] ?? states.operational, '', now - taken, periods(now) - periods(taken));
			return new Response(JSON.stringify({ ...live, archiveVersion: version }));
		}
		const archive = moved(JSON.parse(await read('archive')), '', periods(now), periods(now));
		if (state === 'quiet') archive.incidents = [];
		return new Response(JSON.stringify({ ...archive, version }));
	};

	document.addEventListener('DOMContentLoaded', () => {
		const list = document.getElementById('preview-state');
		if (![...list.options].some((o) => o.value === state)) state = 'operational';
		list.value = state;
		remember(state);
		list.addEventListener('change', () => {
			remember(list.value);
			history.replaceState(null, '', `#${list.value}`);
			location.reload();
		});
	});
})();
