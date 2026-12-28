import { z } from 'astro/zod';

/**
 * The Logo Room's records: one Markdown file per mark (`src/content/logo-room/marks/`) and one per
 * round (`…/rounds/`). They hold what people decide — statuses, guidelines, candidates, rounds, the
 * next step — while the drawings stay in code, built from the site's own data, keyed by the same ids.
 * The room reads both and refuses to build when they disagree (a status for a treatment nobody draws,
 * a candidate with no drawing, a round naming a mark that does not exist).
 *
 * The words are the room's vocabulary: `colour` and `dark` here are the Colour and Dark tiles that the
 * room's code still keys as `filled` and `black`.
 */
export const LOGO_STATUSES = ['exploring', 'designed', 'shipped', 'legacy'] as const;
export const logoStatusSchema = z.enum(LOGO_STATUSES);
export type LogoStatus = z.infer<typeof logoStatusSchema>;

/** The treatments a mark is drawn in, and the materials a set can put it on. */
export const LOGO_TREATMENTS = ['white', 'colour', 'tint', 'dark', 'glyph'] as const;
export const LOGO_MATERIALS = ['white', 'colour', 'tint', 'dark', 'darktint', 'both', 'off'] as const;
export const logoMaterialSchema = z.enum(LOGO_MATERIALS);
/**
 * What a proposal can set a status on: the treatments, plus the Dark tint tile and the White + Dark
 * pair, which only the bench draws.
 */
export const LOGO_PROPOSAL_KEYS = ['white', 'colour', 'tint', 'dark', 'darktint', 'both', 'glyph'] as const;
export type LogoProposalKey = (typeof LOGO_PROPOSAL_KEYS)[number];
export type LogoMaterial = z.infer<typeof logoMaterialSchema>;

/**
 * What a decision on a mark settles, as the sheet's composer offers it: a note that carries one of these
 * is a decision, any other note is a comment.
 */
export const LOGO_DECISIONS = {
	drawing: 'Drawing',
	treatment: 'Treatment',
	colour: 'Colour',
	name: 'Name',
	set: 'In the set',
	other: 'Other',
} as const;
export type LogoDecision = keyof typeof LOGO_DECISIONS;
const logoDecisionSchema = z.enum(Object.keys(LOGO_DECISIONS) as [LogoDecision, ...LogoDecision[]]);

/** A colour as a record writes it: a hex, or a theme token as `var(--token)`. */
const colourValueSchema = z.string().regex(/^#[0-9a-f]{6}$|^var\(--[a-z0-9-]+\)$/);
/**
 * One tone of a mark: its value on light grounds and, where it needs another than its token's own dark
 * value (or has no token), its value on dark ones. With neither, the room derives the dark value: the
 * light one taken toward white until it holds 3:1 on night.
 */
export const logoToneSchema = z.object({ light: colourValueSchema, dark: colourValueSchema.optional() });
export type LogoTone = z.infer<typeof logoToneSchema>;
/** The two tones a mark can have, as a proposal changes them: any value of either, as a hex. */
const proposedToneSchema = z.object({
	light: z
		.string()
		.regex(/^#[0-9a-f]{6}$/)
		.optional(),
	dark: z
		.string()
		.regex(/^#[0-9a-f]{6}$/)
		.optional(),
});
export const logoProposedColoursSchema = z.object({
	first: proposedToneSchema.optional(),
	second: proposedToneSchema.optional(),
});

/** A mark's guideline: the same five lines for every mark, only what holds over time. */
export const logoGuidelineSchema = z.object({
	/** The parts of the drawing. */
	symbol: z.array(z.string()).min(1),
	/** How it is used on a light ground. */
	light: z.string(),
	/** How it is used on a dark ground. */
	dark: z.string(),
	/** What stands in for it at small sizes. */
	small: z.string(),
	/** What not to do, each with its reason after a colon. */
	dont: z.array(z.string()).default([]),
});

/** A version of a mark under review: Current, A, B… One with no drawing yet is a slot, "to draw". */
export const logoCandidateSchema = z.object({
	id: z.string().regex(/^(current|[a-z])$/),
	status: logoStatusSchema,
	note: z.string(),
	/** The material it puts the mark on in a set, where a round can pick it. */
	material: logoMaterialSchema.optional(),
	/** No drawing yet. */
	toDraw: z.boolean().default(false),
});

export const logoMarkSchema = z.object({
	/** Its place in the set, across groups. */
	order: z.number().int(),
	label: z.string(),
	group: z.enum(['Platform', 'Ecosystem', 'AI']),
	/** Its kind, a kicker's few words. Left out, the homepage card's kicker says it. */
	kind: z.string().optional(),
	/** What the product is and what its mark carries, in a line or two: the sheet's lede. */
	about: z.string(),
	/** The treatment that represents it in a set. */
	signature: z.enum(['white', 'colour']),
	/** What its colour does. */
	colourRole: z.string(),
	/**
	 * Its colours, two tones at most. `first` fills its Colour tile, or sits beside its White tile as its
	 * accent; `second` is the second tone of two-tone artwork, left out where the artwork has one tone.
	 * The room draws its own tiles in them; the site's shipped cells keep the site's values, which the
	 * mark's sheet lists beside them. Required of a mark drawn from its file (`marks/<id>/mark.svg`).
	 */
	colours: z.object({ first: logoToneSchema, second: logoToneSchema.optional() }).optional(),
	/** The status of each treatment it is drawn in; a treatment left out is not drawn. */
	treatments: z.partialRecord(z.enum(LOGO_TREATMENTS), logoStatusSchema),
	/** A declared departure from the baseline, with the still version it must provide. */
	exception: z.object({ what: z.string(), fallback: z.string() }).optional(),
	guideline: logoGuidelineSchema,
	/** Its versions under review; none for a settled mark. */
	candidates: z.array(logoCandidateSchema).default([]),
	/**
	 * What it waits for outside a round: a question for the team (`decide`), artwork to make (`draw`) or
	 * code to change (`build`), each read as the verb and then `what`. A round needs no action here: its
	 * marks show as under review, and its candidates still to draw as `draw`. None, and out of every
	 * round, the mark is settled.
	 */
	actions: z
		.array(z.object({ kind: z.enum(['decide', 'draw', 'build']), what: z.string(), done: z.coerce.date().optional() }))
		.default([]),
	/**
	 * What someone proposes and the team has not decided: a status for a treatment, a colour, a new name,
	 * or taking the mark out of the set. Written by the room (Save to repo, Copy as patch) and reviewed as
	 * a pull request; deciding it means moving it into the record (`treatments`, `label`), or deleting the
	 * record for a removal, and deleting it here.
	 */
	proposed: z
		.object({
			treatments: z.partialRecord(z.enum(LOGO_PROPOSAL_KEYS), logoStatusSchema).default({}),
			/** New values for its tones: either tone's light or dark value, each on its own. */
			colours: logoProposedColoursSchema.optional(),
			label: z.string().trim().min(1).max(40).optional(),
			remove: z.boolean().optional(),
			/** A new drawing, named for where it came from; its artwork is `marks/<id>/proposed.svg`. */
			drawing: z.string().trim().min(1).max(120).optional(),
		})
		.optional(),
	/** Notes on the mark, oldest first, as the sheet lists them: a comment, or a decision and what it settles. */
	notes: z
		.array(z.object({ at: z.coerce.date(), text: z.string().min(1), decision: logoDecisionSchema.optional() }))
		.default([]),
});
export type LogoMark = z.infer<typeof logoMarkSchema>;

/**
 * A TILE AS A SET DRAWS IT. A set can say what no candidate of a mark can: a name, a tile recipe the
 * shipped set does not have, a drawing, a scale. It says so here, per mark, and keeps the drawings
 * beside its record (`sets/<set>/<art>.svg`), so a proposed set never touches a mark's record or the
 * shipped set. The room draws these on the Studio's canvas (the `own` material) and in the Overview.
 */
export const LOGO_SET_TILES = ['white', 'colour', 'tint', 'glass', 'waves'] as const;
const tileHexSchema = z.string().regex(/^#[0-9a-f]{6}$/);
export const logoSetTileSchema = z.object({
	/** Its name in this set, where the set gives it another. */
	name: z.string().trim().min(1).max(40).optional(),
	/**
	 * What the tile is made of. white: the White tile · colour: filled with `hue` · tint: `hue` as a
	 * gradient lit from above · glass: an app icon's pale, top-lit tile · waves: the AI mark's colours
	 * sliding behind the drawing.
	 */
	tile: z.enum(LOGO_SET_TILES),
	/** The drawing, a file beside the set: `sets/<set>/<art>.svg`. Left out, the mark's id. */
	art: z
		.string()
		.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
		.optional(),
	/**
	 * The drawing's width as a share of the tile, in percent, for a tile that departs from the set's
	 * `fill` for its kind. Left out, as every tile of its kind.
	 */
	scale: z.number().min(40).max(90).optional(),
	/** The tile's colour, where it is not the mark's own first colour: a hex, or a token (the `--tint-*`). */
	hue: colourValueSchema.optional(),
	/** The drawing's colour, for one drawn in `currentColor`; left out, the tile's own ink. */
	ink: tileHexSchema.optional(),
	/** Its one line of description in the lists: the menu's and the footer's. */
	line: z.string().max(60).optional(),
	/** What changes against the set it is based on, in a line. */
	change: z.string().optional(),
	/**
	 * Where the tile stands in this set, where it is not the set's own status: `legacy` for a mark the
	 * set keeps on record but does not draw on the live site. Left out, `exploring` in a proposed set.
	 */
	status: logoStatusSchema.optional(),
});
export type LogoSetTile = z.infer<typeof logoSetTileSchema>;
export const logoRoundSchema = z.object({
	label: z.string(),
	/** Its name in a list of sets: a word or two, never its number again. */
	name: z.string().max(20),
	state: z.enum(['open', 'decided']),
	opened: z.coerce.date(),
	decided: z.coerce.date().optional(),
	title: z.string(),
	/** Its annotation in the Studio, under the set's name: what the set proposes and what it builds on. */
	summary: z.string(),
	/** One candidate per mark it settles, with the reason. */
	picks: z.array(z.object({ mark: z.string(), candidate: z.string(), why: z.string() })).default([]),
	/** Marks under review with no pick yet. */
	reviews: z.array(z.string()).default([]),
	/**
	 * What the round decides and what a new drawing in it has to meet: short topics, each a few terse
	 * points (a mark, a colour, the redraws), or a plain line where a topic would be too much.
	 */
	brief: z
		.array(z.union([z.string(), z.object({ topic: z.string().max(40), points: z.array(z.string()).min(1) })]))
		.default([]),
	/**
	 * The directions it weighs side by side before any pick: each a short name, what it means, and the
	 * marks it works on. `art: mascot` draws the AI mascot in place of marks, for a route that is a
	 * character rather than a mark.
	 */
	routes: z
		.array(
			z.object({
				name: z.string().max(24),
				what: z.string(),
				marks: z.array(z.string()).default([]),
				art: z.enum(['mascot']).optional(),
			})
		)
		.default([]),
	/**
	 * The colours it proposes for the set, as departures from today's: mark → its new colour on light.
	 * The Studio tries them all at once from the round's card; deciding the round moves them into the
	 * theme's `--color-product-*` tokens, with their dark values.
	 */
	palette: z.record(z.string(), z.string().regex(/^#[0-9a-f]{6}$/)).default({}),
	/** The set it proposes, as departures from the shipped one: mark → material. */
	set: z.record(z.string(), logoMaterialSchema).default({}),
	/**
	 * What it covers that is not a mark yet, in groups: the License Portal's plans, say. Each plan has a
	 * shade, 0 (pure white) to 4 (the deepest), for a round that tells plans apart by shading one mark.
	 */
	scope: z
		.array(
			z.object({
				group: z.string(),
				note: z.string().optional(),
				/** The tile its plans are shaded on: the White tile, the product's Colour tile, or its Dark tint tile. */
				tile: z.enum(['white', 'colour', 'darktint']).default('white'),
				/** The product whose colour a Colour or Dark tint tile takes, by its mark id. */
				mark: z.string().optional(),
				plans: z.array(z.object({ name: z.string(), shade: z.number().int().min(0).max(4) })).default([]),
			})
		)
		.default([]),
});
export type LogoRound = z.infer<typeof logoRoundSchema>;

/**
 * A SET: the whole family as one configuration — which marks are in it, under which names and in which
 * order, on which tiles, at which fill. The shipped set is one record; a proposal is another, based on
 * it and saying only where it departs. A round is a different thing: a review of candidates for a mark
 * or two.
 *
 *   - `shipped`: the set the live pages draw. One record: the Studio and the Overview open on it. When a
 *     proposal ships, its record becomes the shipped one, with the values that went live, and the set it
 *     replaced becomes `legacy`.
 *   - `proposed`: a set under review; nothing in it is built yet.
 *   - `legacy`: a set that shipped once, kept on record.
 */
export const LOGO_SET_STATUSES = ['shipped', 'proposed', 'legacy'] as const;
export const logoSetSchema = z.object({
	/** Its name in the list of sets: a word or two. */
	name: z.string().max(24),
	status: z.enum(LOGO_SET_STATUSES),
	/** The set it starts from, and replaces once it ships: the Overview's Before. */
	basedOn: z.string().optional(),
	opened: z.coerce.date().optional(),
	/** The day it went live. */
	shipped: z.coerce.date().optional(),
	title: z.string(),
	/** Its annotation in the Studio, under the set's name. */
	summary: z.string(),
	/** What the set settles, as a round's brief is written: short topics, each a few terse points. */
	brief: z
		.array(z.union([z.string(), z.object({ topic: z.string().max(40), points: z.array(z.string()).min(1) })]))
		.default([]),
	/** Its members, as departures from the set it is based on: mark → material; `off` leaves a mark out. */
	set: z.record(z.string(), logoMaterialSchema).default({}),
	/** The tiles it draws itself, by mark: each takes the `own` material in the set. */
	tiles: z.record(z.string(), logoSetTileSchema).default({}),
	/** The order it lists the marks in; a mark left out keeps its place after them. */
	order: z.array(z.string()).default([]),
	/**
	 * THE SET'S FILL: how much of its tile the artwork takes, in percent. `base` is every kind's share; a
	 * kind named beside it — the logomark, an icon, a product's glyph, a wide product's glyph — is a rule
	 * of its own. It holds for every tile in the set: a fill is the set's, not a tile's. Left out, the
	 * ladder the tile component ships (artwork at 70, wide art at 80).
	 */
	fill: z
		.object({
			base: z.number().min(40).max(90).optional(),
			logo: z.number().min(40).max(90).optional(),
			icon: z.number().min(40).max(90).optional(),
			product: z.number().min(40).max(90).optional(),
			wide: z.number().min(40).max(90).optional(),
		})
		.optional(),
});
export type LogoSet = z.infer<typeof logoSetSchema>;

/** A colour as a token would hold it: a light value and a dark one, each a six-digit hex. */
const hexSchema = z.string().regex(/^#[0-9a-f]{6}$/);

/**
 * `palette.md`: colours proposed for the set that no product wears yet, each with the token it would
 * become and its light and dark values. The Studio writes it (Copy as patch); deciding one moves it
 * into `src/styles/_theme.scss` and deletes it here.
 */
export const logoPaletteSchema = z.object({
	proposed: z
		.array(
			z.object({
				name: z.string().min(1).max(32),
				token: z.string().regex(/^--color-product-[a-z0-9]+(-[a-z0-9]+)*$/),
				light: hexSchema,
				dark: hexSchema,
				/** A secondary: the mark whose colour it seconds, as the second tone of two-tone artwork. */
				of: z
					.string()
					.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
					.optional(),
			})
		)
		.default([]),
});
export type LogoPalette = z.infer<typeof logoPaletteSchema>;

/** What the room sends to Save to repo: one mark's proposal and notes, whole, to replace the file's. */
export const logoSaveSchema = z.object({
	mark: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
	treatments: z.partialRecord(z.enum(LOGO_PROPOSAL_KEYS), logoStatusSchema),
	colours: logoProposedColoursSchema.optional(),
	label: z.string().trim().min(1).max(40).optional(),
	remove: z.boolean().optional(),
	/** A new drawing: its name, and its artwork for `marks/<id>/proposed.svg`. None takes the file away. */
	drawing: z.object({ label: z.string().trim().min(1).max(120), svg: z.string().min(1).max(200_000) }).optional(),
	notes: z
		.array(
			z.object({
				at: z.iso.datetime(),
				text: z.string().trim().min(1).max(2000),
				decision: logoDecisionSchema.optional(),
			})
		)
		.max(200),
});

/** What the room sends to add a mark drafted in the Studio: its record's fields and its artwork. */
export const logoCreateSchema = z.object({
	mark: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
	label: z.string().trim().min(1).max(40),
	group: z.enum(['Platform', 'Ecosystem', 'AI']),
	about: z.string().trim().max(400).default(''),
	hue: z.string().regex(/^#[0-9a-f]{6}$/),
	dark: z
		.string()
		.regex(/^#[0-9a-f]{6}$/)
		.optional(),
	second: z
		.string()
		.regex(/^#[0-9a-f]{6}$/)
		.optional(),
	secondDark: z
		.string()
		.regex(/^#[0-9a-f]{6}$/)
		.optional(),
	status: z.enum(['exploring', 'designed']),
	order: z.number().int(),
	svg: z.string().min(1).max(200_000),
});
