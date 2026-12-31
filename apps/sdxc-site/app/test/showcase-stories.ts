/**
 * Showcase items for stories: one of each status and most categories, with a drawn picture for a
 * cover, so the gallery and a case study can be shown without the captured screenshots.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";

import type { ShowcaseFilter, ShowcaseItem } from "~/app/services/case-studies";
import type { ShowcaseUsage } from "~/scripts/showcase-usage";

import { tableOfContents } from "~/app/services/article";
import { readContent } from "~/app/services/content";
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

/** What an item uses: a few packages, one with a long name, and components from three places. */
export const STORY_USAGE: ShowcaseUsage = {
	packages: [
		"@sdxc/cache",
		"@sdxc/catch-response-middleware",
		"@sdxc/dates",
		"@sdxc/jobs",
		"@sdxc/result",
		"@sdxc/ui",
	],
	components: [
		{ name: "AppShell", path: "app-shell" },
		{ name: "Button", path: "button" },
		{ name: "carouselControls", path: "mixins/carousel-controls" },
		{ name: "UnsavedChangesGuard", path: "behaviors/unsaved-changes-guard" },
	],
};

/** A case study's text: headings, a figure with a caption and one without, and a list. */
const DOCUMENT = unwrap(
	readContent(`
Every customer sees only their own checks, so each one gets a database of its own.

## One place for every customer

A check runs once a minute and writes one row. Nothing it writes can reach another customer.

![The list of checks, two of them failing](${STORY_PICTURE} "The checks that need attention come first")

## What a failure sends

- An alert to whoever is on call
- An incident on the status page
- A note once it recovers

![The status page](${STORY_PICTURE})
`),
);

/** A case study parsed, with the sections its rail lists. */
export const STORY_CASE_STUDY = {
	document: DOCUMENT,
	anchors: [
		...tableOfContents(DOCUMENT).filter((anchor) => anchor.level === 2),
		{ id: "built-with", text: "Built with", level: 2 },
	],
};
