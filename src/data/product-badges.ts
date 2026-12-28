import type { MarkName } from '@data/marks';

/**
 * THE PRODUCT TILES: one per product, by the name the menu and the footer give it, wherever products
 * are listed (the menu's Products and Docs, the footer's map, the docs hub, the Components page). They
 * are the live site's set, in force since 13 November 2026; the decisions behind each are the Logo Room's
 * (`content/logo-room/sets/menu-alignment.md`).
 *
 * The two ways to run the platform are the ThingsBoard logo on a solid tile. A product with a logo of its
 * own stands on a tint of its hue. The mobile app wears the ThingsBoard logo on glass, an app icon's tile.
 */
export interface ProductTile {
	fill: 'solid' | 'tint' | 'glass' | 'waves';
	/** The tile's hue. Glass and waves carry their own colours. */
	accent?: string;
	logo?: 'thingsboard';
	product?: Exclude<MarkName, 'thingsboard'>;
}

export const PRODUCT_TILES = {
	ThingsBoard: { fill: 'solid', accent: '#178649', logo: 'thingsboard' },
	'ThingsBoard Cloud': { fill: 'solid', accent: '#3d50f5', logo: 'thingsboard' },
	'ThingsBoard CLI': { fill: 'waves', product: 'cli' },
	Edge: { fill: 'tint', accent: 'var(--tint-edge)', product: 'edge' },
	'IoT Gateway': { fill: 'tint', accent: 'var(--tint-gateway)', product: 'gateway' },
	'Mobile Application': { fill: 'glass', logo: 'thingsboard' },
	'Trendz Analytics': { fill: 'tint', accent: 'var(--tint-trendz)', product: 'trendz' },
	TBMQ: { fill: 'tint', accent: 'var(--tint-tbmq)', product: 'tbmq' },
	// No list draws it: the menu and the footer link the IoT Hub by name. Kept for the Logo Room's record.
	'IoT Hub': { fill: 'tint', accent: '#f59e0b', product: 'iot-hub' },
} as const satisfies Record<string, ProductTile>;

/** The tile of the product named `name`, as `ui/Mark` takes it. A name with no tile fails the build. */
export function tileOf(name: string): ProductTile {
	const tile = (PRODUCT_TILES as Record<string, ProductTile>)[name];
	if (!tile) throw new Error(`[product-badges] no tile for "${name}"`);
	return tile;
}

/**
 * The menu's badge: the same tile in CSS (`SiteMenu.astro`, `.sm__badge`) with its glyph from the nav
 * sprite (`nav/badge-*.svg`, Mark's artwork cropped to Mark's boxes), not an inline `ui/Mark`. The menu
 * draws 16 badges on two surfaces on every page; inlined, their artwork was 147 KB of HTML (35 KB
 * gzipped) a page. `glyph` is the sprite file.
 */
export interface MenuBadge {
	fill: ProductTile['fill'];
	hue?: string;
	glyph: string;
	/** The glyph's box in px on the 40px tile, as Mark draws it at 40 (`GLYPH_SIZE`). */
	size: number;
}

/** 28 for the logo and a product, 32 for TBMQ, the wide one; the CLI's own share of its tile (`marks.ts`). */
const GLYPH_SIZE: Partial<Record<MarkName, number>> = { tbmq: 32, cli: 26.25 };

/** The menu badge of the product named `name`. */
export function menuBadgeOf(name: string): MenuBadge {
	const { fill, accent, logo, product } = tileOf(name);
	return {
		fill,
		hue: accent,
		glyph: `/src/assets/images/landings/nav/badge-${logo ?? product}.svg`,
		size: (product && GLYPH_SIZE[product]) ?? 28,
	};
}
