/**
 * Showcase items for stories: one of each status and most categories, with a drawn picture for a
 * cover, so the gallery and a case study can be shown without the captured screenshots.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ShowcaseFilter, ShowcaseItem } from "~/app/services/case-studies";

import { STORY_PICTURE } from "~/app/test/stories";

/** The cover every sample item with a picture shares. */
const COVER = {
	src: STORY_PICTURE,
	alt: "The app's first screen",
	width: 1280,
	height: 800,
	viewport: "desktop",
} as const;

/** Items in the order the gallery lists them; the second is source only and has no picture. */
export const STORY_SHOWCASE_ITEMS: [ShowcaseItem, ...ShowcaseItem[]] = [
	{
		slug: "uptime",
		title: "Uptime",
		headline: "Every customer's checks in a place of their own",
		summary: "Uptime monitoring with alerts, incidents and a status page for every customer.",
		kind: "production",
		category: "app",
		href: "#uptime",
		liveHref: "https://example.com",
		sourceHref: "https://example.com/source",
		cover: COVER,
		shots: [],
	},
	{
		slug: "source-only",
		title: "An application with a title long enough to wrap beside its chips",
		headline: "Everything it does can be read",
		summary:
			"It runs nowhere a reader can open, so its case study is about the source: how it is organised, what it installs and what it left out.",
		kind: "production",
		category: "app",
		href: "#source-only",
		liveHref: null,
		sourceHref: "https://example.com/source",
		cover: null,
		shots: [],
	},
	{
		slug: "keel",
		title: "Keel",
		headline: "A metering product, sold with its own numbers",
		summary: "A landing page for usage billing.",
		kind: "demo",
		category: "landing",
		href: "#keel",
		liveHref: "/demos/landing-pages/keel",
		sourceHref: "https://example.com/source",
		cover: COVER,
		shots: [],
	},
	{
		slug: "plinth",
		title: "Plinth",
		headline: "A magazine from one desk",
		summary: "Essays, notes and photographs, each set in its own shape.",
		kind: "demo",
		category: "blog",
		href: "#plinth",
		liveHref: "/demos/blogs/plinth",
		sourceHref: "https://example.com/source",
		cover: COVER,
		shots: [],
	},
];

/** How many items each filter shows. */
export const STORY_SHOWCASE_COUNTS: Record<ShowcaseFilter, number> = {
	all: 40,
	production: 6,
	demo: 34,
	app: 16,
	landing: 11,
	docs: 4,
	blog: 5,
	personal: 3,
};
