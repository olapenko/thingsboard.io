// Copy the site's blog header and footer into examples/shell/, from a post the site renders:
//
//     node tools/extract-shell.mjs http://localhost:4343/blog/ai-solution-creator/
//     python3 tools/sync-shell.py            # then put them into the post pages
//
// Run it against `pnpm dev` (or a preview) of the branch whose chrome the posts should show.
// It needs Google Chrome; it drives it headless over the DevTools protocol, so no packages.
//
// What it writes: header.html and footer.html (sprite icons inlined; scripts, the mega menu's
// dropdown panels, the cloud region dialog and the search dialog dropped: the preview is
// static), shell.css (only the rules that match an element of the two, with their @media and
// @layer wrappers, tested in both themes; element and `*` selectors are scoped to the two roots
// so nothing reaches the post; the custom properties they use are resolved and set on the roots),
// and the images both reference. Links are made absolute to thingsboard.io.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const url = process.argv[2];
if (!url) { console.error('usage: node tools/extract-shell.mjs <post url>'); process.exit(2); }
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'examples', 'shell');
const SITE = 'https://thingsboard.io';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9343, prof = mkdtempSync(join(tmpdir(), 'shell-'));
const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, '--no-first-run'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let t; for (let i = 0; i < 50; i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json(); break; } catch { await sleep(200); } }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const wait = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
await sleep(6000);

const EXTRACT = String.raw`(async () => {
	const DROP = 'script, style, noscript, template, #sm-one, #sm-sheet, dialog.crd, site-search, .print\\:only, astro-dev-toolbar';
	const header = document.querySelector('header.header');
	const footer = document.querySelector('footer.fm');
	if (!header || !footer) throw new Error('header.header or footer.fm not found');
	const roots = [header, footer];
	const els = roots.flatMap((r) => [r, ...r.querySelectorAll('*')]).filter((e) => !e.closest(DROP));
	const warnings = [];

	// a selector part is kept when, with state pseudo-classes and pseudo-elements removed, it matches an element of the two
	const STATE = /:(hover|focus-visible|focus-within|focus|active|visited|checked|disabled|enabled|target|empty|placeholder-shown|popover-open|open|modal)\b(?!-)/g;
	const PSEUDO_EL = /::?(before|after|placeholder|marker|selection|backdrop|file-selector-button|-webkit-[\w-]+|-moz-[\w-]+)\b/g;
	const splitSel = (s) => { const parts = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(' || ch === '[') d++; if (ch === ')' || ch === ']') d--; if (ch === ',' && d === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) parts.push(cur.trim()); return parts; };
	const matchesAny = (part) => {
		let s = part.replace(PSEUDO_EL, '').replace(STATE, '').replace(/:(is|where|not)\(\s*\)/g, '').trim();
		if (!s || /[>+~]\s*$/.test(s)) s = s.replace(/[>+~]\s*$/, '') + ' *';
		try { return els.some((e) => e.matches(s)); } catch { return null; }
	};
	const keep = new Map();
	const walk = (rules, chain) => {
		for (const r of rules) {
			if (r instanceof CSSStyleRule) {
				const kept = splitSel(r.selectorText).filter((p) => { const m = matchesAny(p); if (m === null) warnings.push('untestable: ' + p); return m; });
				if (kept.length) { const k = keep.get(r) || { chain, parts: new Set() }; kept.forEach((p) => k.parts.add(p)); keep.set(r, k); }
				if (r.cssRules && r.cssRules.length) warnings.push('nested rules skipped under: ' + r.selectorText);
			} else if (r instanceof CSSMediaRule || r instanceof CSSSupportsRule || r instanceof CSSLayerBlockRule || (window.CSSContainerRule && r instanceof CSSContainerRule)) {
				walk(r.cssRules, chain.concat([r]));
			}
		}
	};
	const sheets = [...document.styleSheets];
	const prevTheme = document.documentElement.dataset.theme;
	for (const th of ['light', 'dark']) {
		document.documentElement.dataset.theme = th;
		for (const sh of sheets) { try { walk(sh.cssRules, []); } catch (e) { warnings.push('sheet unreadable: ' + (sh.href || 'inline')); } }
	}

	const SCOPE = ':where(.header, .fm)';
	const bare = (p) => !/[.#\[]|^[a-z]+-[a-z-]+/.test(p);
	const scopePart = (p) => {
		if (/^(:root|html|body)$/.test(p)) return null;                  // tokens and inherited values are set on the roots below
		if (/^(:root|html|body)\b|^\[data-theme/.test(p)) return p;        // theme-dependent: the preview sets data-theme as the site does
		if (bare(p)) return SCOPE + ' ' + p;
		return p;
	};
	const wrap = (chain, body) => chain.reduceRight((acc, w) => {
		if (w instanceof CSSMediaRule) return '@media ' + w.media.mediaText + ' { ' + acc + ' }';
		if (w instanceof CSSSupportsRule) return '@supports ' + w.conditionText + ' { ' + acc + ' }';
		if (w instanceof CSSLayerBlockRule) return '@layer ' + w.name + ' { ' + acc + ' }';
		return '@container ' + w.conditionText + ' { ' + acc + ' }';
	}, body);
	const ordered = [];
	const collect = (rules) => { for (const r of rules) { if (keep.has(r)) ordered.push(r); if (r.cssRules) collect(r.cssRules); } };
	for (const sh of sheets) { try { collect(sh.cssRules); } catch {} }
	const css = [], animations = new Set();
	for (const r of ordered) {
		const k = keep.get(r);
		const sel = [...k.parts].map(scopePart).filter(Boolean);
		if (!sel.length) continue;
		const an = r.style.getPropertyValue('animation-name') || r.style.getPropertyValue('animation');
		if (an) an.split(/[\s,]+/).forEach((x) => animations.add(x));
		css.push(wrap(k.chain, sel.join(', ') + ' { ' + r.style.cssText + ' }'));
	}
	for (const sh of sheets) { try { for (const r of sh.cssRules) if (r instanceof CSSKeyframesRule && animations.has(r.name)) css.push(r.cssText.replace(/\s+/g, ' ')); } catch {} }
	const layerOrder = [];
	for (const sh of sheets) { try { for (const r of sh.cssRules) if (r instanceof CSSLayerStatementRule) layerOrder.push(r.cssText); } catch {} }

	// custom properties the kept rules use, and the ones those reference, resolved on each root per theme
	const used = new Set(); const scan = (txt) => { for (const m of txt.matchAll(/var\(\s*(--[\w-]+)/g)) used.add(m[1]); };
	scan(css.join('\n'));
	const tokens = {};
	for (const th of ['light', 'dark']) {
		document.documentElement.dataset.theme = th;
		for (const [name, root] of [['header', header], ['footer', footer]]) {
			const cs = getComputedStyle(root);
			let grew = true; while (grew) { grew = false; for (const v of [...used]) { const n = used.size; scan(cs.getPropertyValue(v)); if (used.size > n) grew = true; } }
			tokens[th + ':' + name] = Object.fromEntries([...used].map((v) => [v, cs.getPropertyValue(v).trim()]).filter(([, v]) => v));
		}
	}
	if (prevTheme) document.documentElement.dataset.theme = prevTheme;
	const cs = getComputedStyle(header.parentElement);
	const inherited = Object.fromEntries(['font-family', 'font-size', 'line-height', 'color', '-webkit-font-smoothing'].map((p) => [p, cs.getPropertyValue(p)]));

	const spriteDocs = {};
	const clean = async (root) => {
		const c = root.cloneNode(true);
		c.querySelectorAll(DROP).forEach((n) => n.remove());
		for (const use of [...c.querySelectorAll('use')]) {
			const href = use.getAttribute('href') || use.getAttribute('xlink:href') || '';
			let sym = null;
			if (href.startsWith('#')) sym = document.getElementById(href.slice(1));
			else if (href) { const [file, frag] = href.split('#'); if (!spriteDocs[file]) spriteDocs[file] = new DOMParser().parseFromString(await (await fetch(file)).text(), 'image/svg+xml'); sym = spriteDocs[file].getElementById(frag); }
			if (!sym) { warnings.push('sprite icon missing: ' + href); continue; }
			const svg = use.closest('svg');
			if (sym.getAttribute('viewBox') && !svg.getAttribute('viewBox')) svg.setAttribute('viewBox', sym.getAttribute('viewBox'));
			const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
			for (const n of sym.childNodes) g.appendChild(n.cloneNode(true));
			use.replaceWith(g);
		}
		c.querySelectorAll('[data-astro-source-file], [data-astro-source-loc]').forEach((e) => { e.removeAttribute('data-astro-source-file'); e.removeAttribute('data-astro-source-loc'); });
		c.querySelectorAll('img').forEach((i) => { i.removeAttribute('srcset'); i.removeAttribute('sizes'); });
		return c.outerHTML;
	};
	return JSON.stringify({ headerHtml: await clean(header), footerHtml: await clean(footer), css, layerOrder, tokens, inherited, warnings: [...new Set(warnings)] });
})()`;

const r = await send('Runtime.evaluate', { expression: EXTRACT, awaitPromise: true, returnByValue: true });
ws.close(); proc.kill(); await new Promise((res) => proc.once('exit', res)); try { rmSync(prof, { recursive: true, force: true }); } catch {}
if (r.result.exceptionDetails) { console.error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); process.exit(1); }
const d = JSON.parse(r.result.result.value);
mkdirSync(OUT, { recursive: true });

// images: fetched from the dev server at 2x, saved next to the shell, referenced as {{shell}}/name
const origin = new URL(url).origin;
const assets = new Map();
const assetName = (src) => {
	const u = new URL(src.replace(/&amp;/g, '&'), origin);
	const inner = u.pathname === '/_image/' ? decodeURIComponent(u.searchParams.get('href') || '') : u.pathname;
	const file = inner.split('?')[0].split('/').pop();
	return u.pathname === '/_image/' ? file.replace(/\.(png|jpe?g|webp)$/, '') + '.webp' : file;
};
const fetchAsset = async (src) => {
	const u = new URL(src.replace(/&amp;/g, '&'), origin);
	if (u.pathname === '/_image/') for (const k of ['w', 'h']) if (u.searchParams.get(k)) u.searchParams.set(k, String(2 * Number(u.searchParams.get(k))));
	const res = await fetch(u);
	if (!res.ok) throw new Error(`asset ${u} → ${res.status}`);
	return Buffer.from(await res.arrayBuffer());
};
const swap = async (text, re) => {
	for (const m of [...text.matchAll(re)]) {
		const src = m[1];
		if (src.startsWith('data:') || src.startsWith('{{shell}}')) continue;
		const name = assetName(src);
		if (!assets.has(name)) { assets.set(name, src); writeFileSync(join(OUT, name), await fetchAsset(src)); }
		text = text.split(src).join(`{{shell}}/${name}`);
	}
	return text;
};
const absolute = (html) => html.replace(/href="\/(?!\/)/g, `href="${SITE}/`).replace(/action="\/(?!\/)/g, `action="${SITE}/`);
const header = absolute(await swap(d.headerHtml, /src="([^"]+)"/g));
const footer = absolute(await swap(d.footerHtml, /src="([^"]+)"/g));
const rules = await swap(d.css.join('\n'), /url\(\s*"?([^")]+)"?\s*\)/g);

// The promo band's height and its scroll-driven collapse live on :root and animate; frozen on the
// roots they would pin the header 40px down. The pages' own frame block defines them, as the site's
// _starlight-overrides.scss does.
const LIVE = new Set(['--promo-h', '--promo-cur', '--sl-nav-height']);
for (const k of Object.keys(d.tokens)) for (const v of LIVE) delete d.tokens[k][v];
const block = (sel, obj) => `${sel} {\n${Object.entries(obj).map(([k, v]) => `\t${k}: ${v};`).join('\n')}\n}`;
const diff = (a, b) => Object.fromEntries(Object.entries(b).filter(([k, v]) => a[k] !== v));
const css = [
	`/* The site's blog header and footer, extracted by tools/extract-shell.mjs from ${new URL(url).pathname} on ${new Date().toISOString().slice(0, 10)}.`,
	"   Do not edit: rerun the tool, then tools/sync-shell.py. Rules keep their @layer, so the post's own",
	'   (unlayered) styles win wherever they overlap. Dark values only need [data-theme]: the preview',
	'   pages set the attribute on load, as the site does. */',
	...d.layerOrder,
	block('.header, .fm', d.inherited),
	block('.header', d.tokens['light:header']),
	block('.fm', d.tokens['light:footer']),
	block(":root[data-theme='dark'] .header", diff(d.tokens['light:header'], d.tokens['dark:header'])),
	block(":root[data-theme='dark'] .fm", diff(d.tokens['light:footer'], d.tokens['dark:footer'])),
	rules,
].join('\n');
writeFileSync(join(OUT, 'header.html'), header + '\n');
writeFileSync(join(OUT, 'footer.html'), footer + '\n');
writeFileSync(join(OUT, 'shell.css'), css + '\n');
console.log(`header ${header.length} B, footer ${footer.length} B, css ${css.length} B (${d.css.length} rules), assets: ${[...assets.keys()].join(', ')}`);
const warn = d.warnings.filter((w) => !/popover-open/.test(w));
if (warn.length) console.log('warnings:\n  ' + warn.join('\n  '));
