/**
 * The specimen pages' captions, MEASURED from what rendered, so they cannot drift from the
 * components: change a component and its caption changes with it. Imported for its effect by
 * Foundations and Components; it measures once on load and again after a resize settles.
 *
 * - `data-m="size,pad,type,…"` on a figure: the readings to take (the keys of `read` below), off the
 *   figure's first child or the element `data-m-el` names, written into its `.kit-m`.
 * - `data-var="--token"`: the token's computed value, as the element's text.
 * - `data-ratios`: the contrast the accent scheme around it keeps, for each text role on its ground.
 * - `data-chip="text|ground|dark-ground|none"` on a palette swatch: its hex and contrast, into the element
 *   after it.
 */

const px = (v: string) => String(Math.round(parseFloat(v) * 10) / 10);

const shadowName = new Map<string, string>();
for (const token of ['--elev-tile', '--elev-tile-hover', '--elev-panel', '--elev-dialog', '--elev-mark']) {
	const probe = document.createElement('div');
	probe.style.boxShadow = `var(${token})`;
	document.body.append(probe);
	shadowName.set(getComputedStyle(probe).boxShadow, token.slice(2));
	probe.remove();
}

const read: Record<string, (el: HTMLElement, cs: CSSStyleDeclaration) => string | null> = {
	size: (el) => {
		const r = el.getBoundingClientRect();
		return `${Math.round(r.width)} × ${Math.round(r.height)}`;
	},
	h: (el) => `${Math.round(el.getBoundingClientRect().height)} tall`,
	pad: (_, cs) => `pad ${px(cs.paddingTop)} ${px(cs.paddingRight)}`,
	type: (_, cs) => {
		const size = parseFloat(cs.fontSize);
		const lh = cs.lineHeight === 'normal' ? '' : ` / ${Math.round((parseFloat(cs.lineHeight) / size) * 100) / 100}`;
		return `${px(cs.fontSize)}${lh} · ${cs.fontWeight}`;
	},
	radius: (_, cs) => {
		const r = cs.borderTopLeftRadius;
		return `r ${r.endsWith('%') ? r : px(r)}`;
	},
	shadow: (_, cs) => (cs.boxShadow === 'none' ? 'no lift' : (shadowName.get(cs.boxShadow) ?? 'own shadow')),
	icon: (el) => {
		const svg = el.querySelector('svg');
		return svg ? `icon ${Math.round(svg.getBoundingClientRect().width)}` : null;
	},
	dur: (_, cs) => {
		const times = cs.transitionDuration.split(',').map((t) => Math.round(parseFloat(t) * 1000));
		const max = Math.max(...times);
		// The first easing of the list: split on the commas between curves, not inside one.
		const ease = cs.transitionTimingFunction.split(/,(?![^(]*\))/)[0].trim();
		return max ? `${max}ms ${ease}` : 'no transition';
	},
};

function measure() {
	document.querySelectorAll<HTMLElement>('[data-m]').forEach((fig) => {
		const sel = fig.dataset.mEl;
		const el = (sel ? fig.querySelector(sel) : fig.firstElementChild) as HTMLElement | null;
		const out = fig.querySelector('.kit-m');
		if (!el || !out) return;
		const cs = getComputedStyle(el);
		out.textContent = (fig.dataset.m ?? '')
			.split(',')
			.map((k) => read[k]?.(el, cs))
			.filter(Boolean)
			.join(' · ');
	});

	document.querySelectorAll<HTMLElement>('[data-var]').forEach((el) => {
		el.textContent = getComputedStyle(el)
			.getPropertyValue(el.dataset.var ?? '')
			.trim();
	});

	// The contrast each scheme's text roles keep, against the ground each is meant for.
	const lum = (colour: string) => {
		const c = channels(colour);
		if (!c) return null;
		const [r, g, b] = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	};
	const ratio = (a: string, b: string) => {
		const la = lum(a);
		const lb = lum(b);
		if (la === null || lb === null) return '–';
		return `${((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)).toFixed(1)}:1`;
	};
	document.querySelectorAll<HTMLElement>('[data-ratios]').forEach((el) => {
		const cs = getComputedStyle(el);
		const v = (name: string) => cs.getPropertyValue(name).trim();
		const indigo = v('--band-indigo') || '#121425';
		el.textContent = `on-fill on fill ${ratio(v('--accent-on-fill'), v('--accent-fill'))} · ink on white ${ratio(v('--accent-ink'), '#ffffff')} · light on indigo ${ratio(v('--accent-light'), indigo)}`;
	});

	// A palette chip: the colour it painted, as hex, and the contrast its `data-chip` names — the colour
	// as text on the page ground, body text on it, or white on it. Read off the chip itself, so a chip
	// inside `data-theme="dark"` measures against the dark ground and the dark text.
	document.querySelectorAll<HTMLElement>('[data-chip]').forEach((chip) => {
		const out = chip.nextElementSibling;
		if (!out) return;
		const cs = getComputedStyle(chip);
		const paint = cs.backgroundColor;
		const c = channels(paint);
		if (!c) {
			out.textContent = 'not set';
			return;
		}
		const hex = `#${c
			.map((v) =>
				Math.round(v * 255)
					.toString(16)
					.padStart(2, '0')
			)
			.join('')}`;
		const mode = chip.dataset.chip;
		const value = document.createElement('code');
		value.textContent = hex;
		out.innerHTML = '';
		chip.title = cs.getPropertyValue(chip.dataset.token ?? '').trim();
		// A colour nothing is read against: its hex alone.
		if (mode === 'none') {
			out.append(value);
			return;
		}
		const against =
			mode === 'ground'
				? cs.getPropertyValue('--color-text').trim()
				: mode === 'dark-ground'
					? '#ffffff'
					: cs.getPropertyValue('--color-bg').trim();
		const r = ratio(hex, against);
		const n = parseFloat(r);
		const grade = n >= 4.5 ? 'text' : n >= 3 ? 'graphic' : 'low';
		const label = mode === 'ground' ? 'text on it' : mode === 'dark-ground' ? 'white on it' : 'on ground';
		const meter = document.createElement('span');
		meter.dataset.grade = grade;
		meter.textContent = `${r} ${label}`;
		out.append(value, meter);
	});
}

/** A computed colour — hex, `rgb()`/`rgba()` or `color(srgb …)` — as 0–1 sRGB channels, or null. */
function channels(colour: string): number[] | null {
	const s = colour.trim();
	const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
	if (hex) {
		const h = hex[1].length === 3 ? [...hex[1]].map((ch) => ch + ch).join('') : hex[1];
		return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
	}
	const nums = (s.match(/-?[\d.]+/g) ?? []).map(Number);
	if (s.startsWith('rgb') && nums.length >= 3) {
		if (nums.length > 3 && nums[3] === 0) return null;
		return nums.slice(0, 3).map((v) => v / 255);
	}
	if (s.startsWith('color(srgb') && nums.length >= 3) return nums.slice(0, 3);
	return null;
}

measure();

let t = 0;
addEventListener('resize', () => {
	clearTimeout(t);
	t = window.setTimeout(measure, 150);
});
export {};
