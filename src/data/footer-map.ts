import { TBMQ_SITE_URL } from '@models/tbmq';
import { CAREERS_URL } from '@models/careers';

/**
 * The site footer's contents (`FooterMap`, `SiteFooter`'s `map` density).
 *
 * WHAT IT IS FOR. Main's footer (`Landing/Footer`, retired here) says "Get Started · Documentation ·
 * Use cases · Blog · Services · Contact us" and nothing about what ThingsBoard is made of. This one maps the platform: the two ways
 * to run it, the products around it, what you build with it, and where each of those is documented.
 *
 * THE WORDS ARE THE SITE'S OWN, not new copy. The two groups of the map are the Products menu's
 * ("IoT platforms", "Product ecosystem", `data/navigation.ts`); each ecosystem product's line is its
 * homepage card's kicker (`data/homeEcosystem.ts`); the two platforms' lines are the Products
 * section's sentence split in two ("We host, scale and upgrade it for you, or you deploy it inside
 * your own network"). The link columns name pages that exist — every href below was checked against
 * `src/pages/` and `src/content/docs/` when it was written.
 */

export interface FooterProduct {
	/** Also the name its tile goes by (`tileOf`, `data/product-badges.ts`). */
	name: string;
	line: string;
	href: string;
	external?: boolean;
}

export interface FooterLink {
	label: string;
	href: string;
	external?: boolean;
}

export interface FooterColumn {
	title: string;
	links: FooterLink[];
	/**
	 * The column's own last word — Solutions' "All use cases", Docs' "Documentation" — set apart from the
	 * list as links with an arrow: sections of the site, where the list above them is pages.
	 */
	more?: FooterLink[];
	/** Set under the column before it, as a second list in that column (Customers under Services). */
	stacked?: boolean;
}

/** The two ways to run it. */
export const FOOTER_PLATFORMS: FooterProduct[] = [
	{
		name: 'ThingsBoard Cloud',
		line: 'Hosted and run by us',
		href: '/products/paas/',
	},
	{
		// Named as the menu names it: "ThingsBoard", beside "ThingsBoard Cloud". The map's line under it
		// says where it runs. Both lines fit the footer's equal tracks (161px beside the mark).
		name: 'ThingsBoard',
		line: 'Runs on your servers',
		href: '/products/thingsboard-pe/',
	},
];

/**
 * What goes around it: the CLI first, as the menu has it, then the homepage's ecosystem order less its
 * layout: the two that extend the platform's reach (Edge, Gateway), the broker, analytics and the app.
 * Six, two full rows of the map's three tracks.
 */
export const FOOTER_ECOSYSTEM: FooterProduct[] = [
	{
		name: 'ThingsBoard CLI',
		line: 'For AI coding agents',
		href: '/docs/pe/user-guide/cli/',
	},
	{
		name: 'Edge',
		line: 'Edge computing',
		href: '/products/thingsboard-edge/',
	},
	{
		name: 'IoT Gateway',
		line: 'Protocol bridge',
		href: '/docs/iot-gateway/',
	},
	{
		name: 'TBMQ',
		line: 'Dedicated MQTT broker',
		href: TBMQ_SITE_URL,
		external: true,
	},
	{
		name: 'Trendz Analytics',
		line: 'Analytics & AI',
		href: '/products/trendz/',
	},
	{
		// Named as the menu and its own page name it ("IoT Mobile Application builder").
		name: 'Mobile Application',
		line: 'iOS & Android',
		href: '/products/mobile/',
	},
];

/** The marketplace: a link in the row under the products, not a tile among them, as on the live site. */
export const FOOTER_IOT_HUB: FooterLink = { label: 'IoT Hub', href: '/iot-hub/' };

/**
 * `focus` layout: the two pages that sit in the panel's one "Platform" group beside the two
 * platforms, as peers — the product in its two forms, then what it costs and where it installs. A
 * mark and a name each, no line: a "Start here" group over them made Pricing read as a first step,
 * and two icon links at the row's end read as an afterthought. A page here is not repeated in the
 * columns below.
 */
export const FOOTER_HIGHLIGHTS: (FooterLink & { icon: string })[] = [
	{ label: 'Pricing', href: '/pricing/', icon: 'tabler:tag' },
	{ label: 'Installation options', href: '/installations/', icon: 'tabler:download' },
];

/** Under the map, across both groups, on the left: what it costs, where it installs, what to add to it. */
export const FOOTER_PLATFORM_LINKS: FooterLink[] = [
	{ label: 'Pricing', href: '/pricing/' },
	{ label: 'Installation options', href: '/installations/' },
	FOOTER_IOT_HUB,
];

/**
 * The same row's right end: the License Portal, the "License Server" account the pricing FAQ sends
 * people to, for the self-hosted customer buying or renewing keys. Captioned, because the name alone
 * does not say who it is for — the two links beside it are for someone still choosing.
 */
export const FOOTER_LICENSE_PORTAL = {
	caption: 'Buying or renewing a license?',
	label: 'License portal',
	href: 'https://license.thingsboard.io/',
};

/**
 * The link columns, the menu's sections in the menu's order (Products is the platform map above
 * them): one heading each. The rule is that A PAGE HAS ONE NAME AND ONE HOME in the menu and here,
 * and the footer may show fewer of a section's links; two exceptions were agreed (2026-10-05):
 *
 * - USE CASES, not Solutions: the column lists use cases and closes on their index, so it is named
 *   for them; the menu's Solutions also holds SCADA and the case studies.
 * - CUSTOMERS, a second list under Services: Case studies (the menu's Solutions) and Clients
 *   feedback (the menu's Company), together as the proof, so the columns stand level.
 *
 * An arrowed link closes a list only where an index stands behind it — All use cases, Documentation
 * — or where it is the footer's one action, Contact us. Services has three pages and no index. Docs
 * carries a developer's first stops, less the CLI, a product in the map above; release notes are one click inside, GitHub is on the Follow
 * line alone. The partner programmes are left out: their hub is a technical page, and the menu
 * carries the three.
 *
 * NO "BUILD" COLUMN (dropped 2026-09-29). It listed capabilities — connect devices, rule engine,
 * twins, white-labeling — but seven of its eight links landed in the docs, which the Docs column
 * already covers; the header has no capabilities menu for it to mirror; and it said SCADA twice. It
 * comes back when the capability pages (`/device-management/`, `/iot-data-visualization/`…) are
 * rebuilt, pointing at those rather than at the docs.
 */
export const FOOTER_COLUMNS: FooterColumn[] = [
	{
		title: 'Use cases',
		links: [
			{ label: 'Smart energy', href: '/use-cases/smart-energy/' },
			{ label: 'Smart metering', href: '/use-cases/smart-metering/' },
			{ label: 'Environment monitoring', href: '/use-cases/environment-monitoring/' },
			{ label: 'Smart farming', href: '/use-cases/smart-farming/' },
			{ label: 'Site fleet tracking', href: '/use-cases/site-fleet-tracking/' },
			{ label: 'SCADA systems', href: '/use-cases/scada/' },
		],
		more: [{ label: 'All use cases', href: '/use-cases/' }],
	},
	{
		title: 'Services',
		links: [
			{ label: 'Development services', href: '/services/development-services/' },
			{ label: 'Support plans', href: '/services/' },
			{ label: 'Trainings', href: '/services/trainings/' },
		],
	},
	{
		title: 'Customers',
		stacked: true,
		links: [
			{ label: 'Case studies', href: '/case-studies/' },
			{ label: 'Clients feedback', href: '/clients-feedback/' },
		],
	},
	{
		// A developer's first stops, in the order they come to them; Documentation, the index, closes.
		title: 'Docs',
		links: [
			{ label: 'Getting started', href: '/docs/pe/getting-started/' },
			{ label: 'Connect devices', href: '/docs/pe/connect-iot-devices/' },
			{ label: 'REST API', href: '/docs/pe/reference/rest-api/' },
		],
		more: [{ label: 'Documentation', href: '/docs/pe/' }],
	},
	{
		title: 'Company',
		links: [
			{ label: 'About us', href: '/company/' },
			{ label: 'Blog', href: '/blog/' },
			{ label: 'Media kit', href: '/mediakit/' },
			{ label: 'Careers', href: CAREERS_URL, external: true },
		],
		more: [{ label: 'Contact us', href: '/contact-us/' }],
	},
];

/**
 * The Follow line: only the channels that are kept up (checked 2026-09-29) and that are news, not
 * product. YouTube's tutorials are the evergreen ones, LinkedIn posts daily, GitHub is where the
 * releases land and the stars are given (it left the Docs column on 2026-10-05). Left out: X (silent since
 * August 2025), Stack Overflow (no question for ten months, most unanswered), Instagram (team life,
 * not the product), Facebook (kept up, but re-posts with little reach). The shared
 * `data/socialNetworks.ts` keeps all seven, as main's footer read them.
 */
export const FOOTER_SOCIAL = [
	{ icon: 'simple-icons:youtube', name: 'YouTube' },
	{ icon: 'simple-icons:linkedin', name: 'LinkedIn' },
	{ icon: 'simple-icons:github', name: 'GitHub' },
];

/**
 * The bottom line's legal links: the ones that apply to anyone on any page. There is no site-wide
 * terms or privacy page, so the pair is Cloud's — the service most readers sign up for — and the
 * cookie policy is the site's own (the cookie banner links it too). Named as Cloud's, not as plain
 * "Terms" and "Privacy": they cover the service, and a reader of this site is not only a Cloud user.
 *
 * Left to their own pages: the DPA (both Cloud terms pages link it), the License agreement and the
 * On-premises EULA (paid-licence documents; the On-premises page and the License Portal carry them),
 * the EU Cloud pair, and the Community Grant agreement.
 */
export const FOOTER_LEGAL: FooterLink[] = [
	{ label: 'Cloud terms of use', href: '/products/paas/terms-of-use/' },
	{ label: 'Cloud privacy policy', href: '/products/paas/privacy-policy/' },
	{ label: 'Cookie policy', href: '/cookie-policy/' },
];

/**
 * The newsletter block: the heading and consent line from main's footer; the lede rewritten
 * (2026-09-30). It promised "no sales mail", and the list does carry product news, so the promise
 * is the one that holds — no spam — and "roughly monthly" becomes plain words. "About once a
 * month" was 406px against the form's 400 and left "No spam." on a line of its own; this is 366.
 */
export const FOOTER_NEWSLETTER = {
	label: 'Keep up with ThingsBoard',
	lede: 'Release notes and IoT know-how, once a month. No spam.',
	consent: 'By subscribing you agree to receive newsletters from ThingsBoard, Inc.',
	action: 'https://static.mailerlite.com/webforms/submit/r9r9x7',
	// Shown in the form's place once MailerLite accepts the address — upstream's words, as main's
	// footer and the blog's forms put them.
	thanks: { title: 'Thank you for your interest in ThingsBoard!', text: 'Have a great day!' },
};

/**
 * Under the logo: main's meta description for the homepage (`LIVE_HERO.pageDescription`) less its
 * "ThingsBoard is an", which the logo above it already says. Not this branch's older description:
 * that one calls the platform open-source, and from 4.4 it is source-available.
 */
export const FOOTER_TAGLINE =
	'All-in-one IoT platform that gives you everything you need to build, deploy, and scale IoT solutions.';

/**
 * THE DOCS FOOTER (`SiteFooter` at the `docs` density): lighter than the map — no platform grid,
 * no newsletter — and richer than the six-link row it replaces. Three short columns: where the
 * platform is run and bought, where to learn it, and where to get help. Every page named is one the map
 * carries; the first column's marks are the map's platform badges. The follow line and the base row
 * are the map's own.
 */
export const FOOTER_DOCS_COLUMNS: FooterColumn[] = [
	{
		title: 'Platform',
		links: [
			{ label: 'ThingsBoard Cloud', href: '/products/paas/' },
			{ label: 'ThingsBoard', href: '/products/thingsboard-pe/' },
			{ label: 'Pricing', href: '/pricing/' },
			{ label: 'Installation options', href: '/installations/' },
			{ label: 'License portal', href: 'https://license.thingsboard.io/', external: true },
		],
	},
	{
		title: 'Learn',
		links: [
			{ label: 'Getting started', href: '/docs/pe/getting-started/' },
			{ label: 'Documentation', href: '/docs/pe/' },
			{ label: 'Use cases', href: '/use-cases/' },
			{ label: 'Case studies', href: '/case-studies/' },
			{ label: 'IoT Hub', href: '/iot-hub/' },
			{ label: 'Blog', href: '/blog/' },
		],
	},
	{
		// "Get help", not "Company" (2026-10-05): Support plans is Services' in the menu and the map, so
		// under "Company" it was filed twice; the docs reader's third question is who answers them.
		// Partners is out, as from the map: its hub is a technical page.
		title: 'Get help',
		links: [
			{ label: 'Support plans', href: '/services/' },
			{ label: 'Clients feedback', href: '/clients-feedback/' },
			{ label: 'Contact us', href: '/contact-us/' },
			{ label: 'Careers', href: CAREERS_URL, external: true },
		],
	},
];
