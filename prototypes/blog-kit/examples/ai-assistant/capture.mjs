// Captures the AI Assistant post's screens from the design-ai-2.0 prototype: a 1280 × 800 window at 115 % zoom and
// DPR 2, so each file is 2560 × 1600. GUIDE.md 1.2 asks 125 % for a whole screen with the full sidebar, but at 125 %
// the layout is 1024 px wide and two of these screens collapse: a file opens over the chat instead of beside it, and
// the docked chat drops under the dashboard (both switch at 1100 px). 115 % is the step below that keeps them side by
// side, used for every shot so the post has one zoom.
//
//   python3 serve.py 8761                      (in design-ai-2.0, the prototype's own server)
//   node capture.mjs [name …]                  (here; no names = every shot)
//
// It drives the same flow a person would: a new chat with one request, the two questions, the plan, Run, the two
// approvals, the first value (the prototype's simulated arrival), then the dashboard with the docked chat. Each shot is a
// whole viewport PNG in images/raw/ (git-ignored); images.json crops them. Before a shot the seeded person (the
// designer's own name and email) is swapped for a demo one, as GUIDE.md 1.3 asks. Chrome runs headless with its own
// throw-away profile, so the prototype's state here never touches a browser anyone uses.
//
// When the release build can be signed in to, these shots are retaken there (visuals.md says what each must show).

import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const RAW = join(HERE, 'images', 'raw');
const BASE = process.env.PROTO || 'http://localhost:8761';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9341;
// the zoom as Chrome does it: the layout is the window divided by the zoom, and the pixels per CSS px grow by it
const ZOOM = Number(process.env.ZOOM || 1.15);
const VIEW = { width: Math.round(1280 / ZOOM), height: Math.round(800 / ZOOM), deviceScaleFactor: 2 * ZOOM, mobile: false };
const ONLY = process.argv.slice(2);

// the seeded person, swapped for a demo one in every text node and attribute the page draws. Who the prototype signs in
// is read from capture.local.json beside this file, git-ignored so a real name and email stay out of the repository:
//   { "person": "First Last", "email": "first@example.org" }
const DEMO = { person: 'Alex Morgan', email: 'alex.morgan@example.com' };
const SEED = (() => { try { return JSON.parse(readFileSync(join(HERE, 'capture.local.json'), 'utf8')); } catch { return {}; } })();
if (!SEED.person) console.warn('capture.local.json names no seeded person: the signed-in name is not swapped, check every shot');
const initials = (name) => name.split(/\s+/).map((w) => w[0]).join('').toUpperCase();
const SCRUB = SEED.person
	? [[SEED.person, DEMO.person], [SEED.email, DEMO.email], [SEED.person.split(/\s+/)[0], DEMO.person.split(/\s+/)[0]]].filter(([a]) => a)
	: [];
const AVATAR = SEED.person ? [initials(SEED.person), initials(DEMO.person)] : null;
const SCRUB_JS = `(() => {
	const pairs = ${JSON.stringify(SCRUB)};
	const fix = (s) => pairs.reduce((t, [a, b]) => t.split(a).join(b), s);
	const walk = (root) => {
		const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
		for (let n = it.nextNode(); n; n = it.nextNode()) { const v = fix(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
		root.querySelectorAll && root.querySelectorAll('[title],[aria-label]').forEach((el) => ['title', 'aria-label'].forEach((a) => { const v = el.getAttribute(a); if (v && fix(v) !== v) el.setAttribute(a, fix(v)); }));
		// the avatar's initials
		const avatar = ${JSON.stringify(AVATAR)};
		if (avatar) root.querySelectorAll && root.querySelectorAll('*').forEach((el) => { if (el.childElementCount === 0 && el.textContent.trim() === avatar[0]) el.textContent = avatar[1]; });
	};
	const go = () => { if (document.body) walk(document.body); };
	new MutationObserver(go).observe(document, { subtree: true, childList: true, characterData: true });
	// the prototype bar's tab on the page's top edge is prototype chrome, not the product
	document.addEventListener('DOMContentLoaded', () => {
		const s = document.createElement('style');
		s.textContent = '.tb-devbar-peek { display: none !important; }';
		document.head.append(s);
		go();
	});
})();`;

// ------------------------------------------------------------------ Chrome over the DevTools protocol
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, seq = 0;
const pending = new Map(), waiters = [];
function send(method, params = {}) {
	const id = ++seq;
	ws.send(JSON.stringify({ id, method, params }));
	return new Promise((res, rej) => pending.set(id, { res, rej, method }));
}
function once(event) { return new Promise((res) => waiters.push({ event, res })); }

async function start() {
	const profile = mkdtempSync(join(tmpdir(), 'tb-blog-capture-'));
	const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
		'--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--force-color-profile=srgb', '--window-size=1280,800'], { stdio: 'ignore' });
	let target;
	for (let i = 0; i < 50 && !target; i++) {
		await sleep(200);
		try { target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json(); } catch { /* not up yet */ }
	}
	if (!target) throw new Error('Chrome did not start');
	ws = new WebSocket(target.webSocketDebuggerUrl);
	await new Promise((r) => ws.addEventListener('open', r, { once: true }));
	ws.addEventListener('message', (e) => {
		const m = JSON.parse(e.data);
		if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(`${p.method}: ${m.error.message}`)) : p.res(m.result); }
		else if (m.method) for (let i = waiters.length - 1; i >= 0; i--) if (waiters[i].event === m.method) { waiters[i].res(m.params); waiters.splice(i, 1); }
	});
	await send('Page.enable');
	await send('Runtime.enable');
	await send('Emulation.setDeviceMetricsOverride', VIEW);
	await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
	await send('Page.addScriptToEvaluateOnNewDocument', { source: SCRUB_JS });
	return async () => {
		try { ws.close(); } catch { /* */ }
		const exited = new Promise((r) => chrome.once('exit', r));
		chrome.kill();
		await exited;
		try { rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome may still hold a file; the OS clears tmp */ }
	};
}

async function js(expression) {
	const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
	if (r.exceptionDetails) throw new Error(`page: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
	return r.result.value;
}
async function go(path, settle = 1500) {
	const loaded = once('Page.loadEventFired');
	await send('Page.navigate', { url: BASE + path });
	await loaded;
	await sleep(settle);
}
// the visible element whose own text is `text` (a button, a link, a chip), searched inside `scope`
const FIND = (text, scope = 'body', tags = 'button,a,[role="button"],[role="option"],label,li') => `(() => {
	const want = ${JSON.stringify(text)};
	const all = [...document.querySelectorAll(${JSON.stringify(scope)} + ' :is(${tags})')].filter((el) => el.offsetParent || el.getClientRects().length);
	return all.find((el) => el.textContent.replace(/\\s+/g, ' ').trim() === want)
		|| all.find((el) => el.textContent.replace(/\\s+/g, ' ').trim().endsWith(want));
})()`;
async function waitFor(text, { scope, timeout = 30000 } = {}) {
	const t0 = Date.now();
	while (Date.now() - t0 < timeout) { if (await js(`!!${FIND(text, scope)}`)) return; await sleep(250); }
	throw new Error(`timed out waiting for "${text}"`);
}
async function click(text, opts = {}) {
	await waitFor(text, opts);
	await js(`(() => { const el = ${FIND(text, opts.scope)}; el.scrollIntoView({ block: 'center' }); el.click(); })()`);
	await sleep(opts.after ?? 600);
}
async function type(text) {
	await js(`(() => { const ta = [...document.querySelectorAll('.k-composer textarea')].filter((t) => t.offsetParent).pop(); ta.focus(); })()`);
	await send('Input.insertText', { text });
	await sleep(200);
	await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
	await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
}
// any visible text on the page (a heading, a line), not only a control
const HAS = (text, scope = 'body') => `(document.querySelector(${JSON.stringify(scope)}) || document.body).innerText.includes(${JSON.stringify(text)})`;
// the last element on the page whose own text starts with `text` (a title with a chip in it counts)
const LINE = (text) => `(() => {
	const t = ${JSON.stringify(text)}, starts = (e) => (e.innerText || '').trim().startsWith(t);
	return [...document.querySelectorAll('#ob-main *')].filter((e) => starts(e) && ![...e.children].some(starts)).pop();
})()`;
async function waitText(text, { scope, timeout = 30000 } = {}) {
	const t0 = Date.now();
	while (Date.now() - t0 < timeout) { if (await js(HAS(text, scope))) return; await sleep(250); }
	throw new Error(`timed out waiting for the text "${text}"`);
}
// scrolls the chat's log (the prototype's own scroller(), ai.js) so the last line reading `text` sits `top` px under the
// log's top edge; the log stops at its end, so a card near the end lands as high as the log allows
async function scrollChatTo(text, top = 16) {
	await js(`(() => {
		const sc = (() => { const col = document.querySelector('.ob-screen.art-screen .art-chat'); if (col && getComputedStyle(col).overflowY === 'auto') return col; return document.getElementById('ai-canvas-scroll') || document.scrollingElement; })();
		const el = ${LINE(text)};
		if (!el || !sc) return;
		sc.scrollTop += el.getBoundingClientRect().top - sc.getBoundingClientRect().top - ${top};
	})()`);
	await sleep(500);
}
async function shot(name) {
	await sleep(300);
	await js('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
	await sleep(200);
	const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
	writeFileSync(join(RAW, `${name}.png`), Buffer.from(data, 'base64'));
	console.log(`  ${name}.png`);
}

// ------------------------------------------------------------------ the shots, in the post's order
const REQUEST = 'Connect the freezer in Store 12: an ESP32 sending temperature over MQTT. Alert me if it gets warm.';
// the first of the run's step lines, where the log shot starts
const LOG_FROM = process.env.LOG_FROM || 'First message at';
// the introduction and the tour already seen, so neither covers a screen; the ThingsBoard CLI off, since it is a feature
// flag the prototype keeps on to iterate on (the chats panel's CLI row, Home's Use the CLI) and not part of this release
const seen = () =>
	`localStorage.setItem('ai-tour', JSON.stringify({ tour: true, dock: true, home: true, at: Date.now() }));` +
	`localStorage.setItem('ai-cli', 'off');`;

// a card that is cut out of its screen and taller than the log has room for (the second question, the alarm rule's
// approval: the composer and the plan's row cover their foot at 800 high) is taken on a taller window, the width the same
async function tall(take) {
	await send('Emulation.setDeviceMetricsOverride', { ...VIEW, height: Math.round(1040 / ZOOM) });
	await sleep(800);
	await take();
	await send('Emulation.setDeviceMetricsOverride', VIEW);
	await sleep(500);
}

const SHOTS = {
	// Home on a busy day: the greeting, the status chips, the composer, the chats waiting, Alarms and Notifications. The
	// menu compact: the post is about Home here, not the menu (only the AI Assistant page's shot keeps it open)
	async home() {
		await js(`localStorage.setItem('tb-nav-collapsed', '1')`);
		await go('/app/?role=tenant&scenario=busy&bar=0', 2500);
		await shot('home');
		await js(`localStorage.removeItem('tb-nav-collapsed')`);
	},
	// the AI Assistant page, a new chat: where the module lives
	async 'new-chat'() {
		await go('/app/ai/?view=shell&chat=new&bar=0', 2000);
		await shot('new-chat');
	},
	// one request through to the end: the questions, the plan, the approvals, the summary, then the docked chat
	async run() {
		await go('/app/ai/?view=shell&chat=new&bar=0', 2000);
		await type(REQUEST);
		await waitFor('Next', { scope: '#ob-main' });
		await sleep(1200);
		await shot('question-1');
		await click('Next', { scope: '#ob-main', after: 1500 });
		await waitFor('Done', { scope: '#ob-main' });
		await sleep(800);
		await tall(async () => {
			await scrollChatTo('Needs an answer', 24);
			await shot('question-2');
		});
		await click('Done', { scope: '#ob-main', after: 2500 });
		await waitFor('Run', { scope: '#ob-main' });
		await sleep(1200);
		await scrollChatTo('You said', 24);
		await shot('plan');
		await click('Run', { scope: '#ob-main', after: 2000 });
		await waitFor('Create', { scope: '#ob-main' });
		await sleep(1200);
		await scrollChatTo('Create a device', 24);
		await shot('approve-device');
		await click('Create', { scope: '#ob-main', after: 2500 });
		await waitText('The token goes on the', { scope: '#ob-main' });
		await sleep(1500);
		await scrollChatTo('Needs you', 24);
		await shot('hand-over');
		// the prototype's stand-in for the board's first message (its Controls panel, Simulate › Value arrives)
		await js(`[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Value arrives').click()`);
		await waitText('Install an alarm rule', { scope: '#ob-main', timeout: 60000 });
		await sleep(1500);
		await tall(async () => {
			await scrollChatTo('Install an alarm rule', 24);
			await shot('approve-rule');
		});
		await click('Install', { scope: '#ob-main', after: 2500 });
		await waitText('is on its dashboard', { scope: '#ob-main', timeout: 60000 });
		await sleep(1500);
		await shot('done');
		// the run's own record above the summary: one line per step, each with what it touched
		await scrollChatTo(LOG_FROM, 24);
		await shot('log');
		if (process.env.DUMP) console.log(await js(`document.querySelector('#ob-main').innerText.slice(-2500)`));
		// the same chat holding files: the prototype's sample set (Options › Try › Sample files), the two that fit this chat,
		// a rule chain and the setup note. Not the six, whose Modbus script and gateway config belong to another chat. The
		// seeded chats are no good here: the MQTT one is marked Failed, and the gateway one's log carries a Free plan claim
		// held back for the release (docs/30)
		await js(`localStorage.setItem('dev-files', '2')`);
		await go('/app/ai/?view=shell&bar=0', 2500);
		await js(`[...document.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') || '').startsWith('Files in this chat')).click()`);
		await sleep(800);
		await shot('files-list');
		// the menu compact and the chats list closed, so the note's table has the width it needs (GUIDE.md 1.2: the compact
		// sidebar for a screen about its content); both restored after, the menu kept in storage and the rail per tab
		await js(`localStorage.setItem('tb-nav-collapsed', '1')`);
		await go('/app/ai/?view=shell&bar=0', 2500);
		await js(`document.querySelector('button[aria-label="Close chats"]').click()`);
		await sleep(800);
		await js(`[...document.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') || '').startsWith('Files in this chat')).click()`);
		await sleep(800);
		await click('freezer-1-setup.md', { after: 1500 });
		await shot('files-panel');
		await js(`document.querySelector('button[aria-label="Open chats"]').click()`);
		await sleep(500);
		await js(`localStorage.removeItem('dev-files'); localStorage.removeItem('tb-nav-collapsed')`);
		// the dashboard the run made, with the same chat docked beside it; the menu compact, the post is about the dock
		await js(`localStorage.setItem('tb-nav-collapsed', '1')`);
		await go('/app/dashboard/?bar=0', 2500);
		await js(`document.querySelector('button[aria-label="AI Assistant"]').click()`);
		await sleep(1500);
		await shot('docked-open');
		await click('How is it doing?', { after: 6000 });
		await shot('docked');
		await js(`localStorage.removeItem('tb-nav-collapsed')`);
	},
	// a step's line opened, for a tile: what the reads behind an answer asked for and found. The seeded boiler-room chat,
	// since the freezer run's own reads sit under its approvals; the tiles' other fragments come from the shots above
	async tiles() {
		await go('/app/ai/?view=shell&chat=s-boiler&bar=0', 2500);
		await js(`${LINE('Looked up devices, and 1 more')}.click()`);
		await sleep(1000);
		await shot('step-open');
	},
	// Solutions in the chat: a solution at its design, waiting for a go, with the design beside the chat. Not the installed
	// coffee machines: its banner says "live on simulated data", and simulated devices do not ship with v1 (docs/30)
	// The menu compact and the chats list closed, as for the files: with both open, the design's toolbar overlaps itself
	// and its tabs clip at this width.
	async solution() {
		await js(`localStorage.setItem('tb-nav-collapsed', '1')`);
		await go('/app/ai/?view=shell&chat=s-lorawan&bar=0', 3000);
		await js(`document.querySelector('button[aria-label="Close chats"]').click()`);
		await sleep(1500);
		await shot('solution-lorawan');
		await js(`document.querySelector('button[aria-label="Open chats"]').click()`);
		await sleep(500);
		await js(`localStorage.removeItem('tb-nav-collapsed')`);
	},
};

// ------------------------------------------------------------------ run
mkdirSync(RAW, { recursive: true });
const stop = await start();
try {
	await go('/app/?bar=0', 800);
	await js(seen());
	for (const [name, fn] of Object.entries(SHOTS)) {
		if (ONLY.length && !ONLY.includes(name)) continue;
		console.log(name);
		await fn();
	}
} catch (e) {
	console.error(e.message);
	// where the chat stood, to see which step did not come
	try { console.error('--- the chat ends:\n' + (await js(`(document.querySelector('#ob-main') || document.body).innerText.slice(-700)`))); } catch { /* */ }
	process.exitCode = 1;
} finally {
	await stop();
}
