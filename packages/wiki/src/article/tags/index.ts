/**
 * The tags every page may use, each with the attributes it accepts and the component that draws it.
 * One registry is read when a page is parsed and when it is drawn, so the two always agree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { MarkdownComponent } from "@sdxc/markdown/remix";

import * as s from "@remix-run/data-schema";

import type { WikiTag } from "../../contracts.js";

import { Cards } from "./cards.js";
import { Collapsible } from "./collapsible.js";
import { Gallery } from "./gallery.js";
import { InfoboxTag } from "./infobox.js";
import { Item } from "./links.js";
import { WikiMap } from "./map.js";
import { NavBox } from "./nav-box.js";
import { Notice, NOTICE_KINDS } from "./notice.js";
import { PageList } from "./page-list.js";
import { Sortable } from "./sortable.js";
import { Sound } from "./sound.js";
import { Spoiler } from "./spoiler.js";
import { Tab, Tabs } from "./tabs.js";

/** Refuses every attribute, so a misspelled one is reported where it was written. */
const NO_ATTRIBUTES = s.object({}, { unknownKeys: "error" });

/**
 * Types a component that shares context with what is inside it as one a tag may use. A tag's component
 * is typed as sharing none, which only limits what others may read from it.
 */
function standalone<Props, Context>(
	component: (handle: Handle<Props, Context>) => () => RemixNode,
): MarkdownComponent {
	return component as unknown as MarkdownComponent;
}

/** An image of an infobox. */
const IMAGE = s.object({
	src: s.string(),
	alt: s.optional(s.string()),
	caption: s.optional(s.string()),
});

/** A group of an infobox; a row's `id` is its label where the tag gives none. */
const GROUP = s.object({
	title: s.optional(s.string()),
	collapsed: s.optional(s.boolean()),
	spoiler: s.optional(s.boolean()),
	rows: s.array(
		s
			.object({
				id: s.optional(s.string()),
				label: s.string(),
				value: s.union([s.string(), s.number()]),
				spoiler: s.optional(s.boolean()),
			})
			.transform((row) => ({ ...row, id: row.id ?? row.label })),
	),
});

/** One category or several, but never none, which would list every page. */
const CATEGORIES = s
	.union([s.string(), s.array(s.string())])
	.refine((category) => category.length > 0, "Name a category");

/** A percent of a side of a map. */
const PERCENT = s
	.number()
	.refine((value) => value >= 0 && value <= 100, "Expected a percent, 0 to 100");

/** The tags of the package. */
export const ARTICLE_TAGS = {
	spoiler: {
		content: "mixed",
		attributes: s.object({ title: s.optional(s.string()) }, { unknownKeys: "error" }),
		component: standalone(Spoiler),
	},
	infobox: {
		content: "none",
		attributes: s.object(
			{
				title: s.optional(s.string()),
				images: s.optional(s.array(IMAGE)),
				groups: s.defaulted(s.array(GROUP), []),
			},
			{ unknownKeys: "error" },
		),
		component: InfoboxTag,
	},
	cards: {
		content: "none",
		attributes: s.object({ pages: s.array(s.string()) }, { unknownKeys: "error" }),
		component: Cards,
	},
	gallery: { attributes: NO_ATTRIBUTES, component: Gallery },
	tabs: { attributes: NO_ATTRIBUTES, component: standalone(Tabs) },
	tab: {
		attributes: s.object({ title: s.string() }, { unknownKeys: "error" }),
		component: Tab,
	},
	notice: {
		attributes: s.object(
			{ kind: s.optional(s.enum_(NOTICE_KINDS)), title: s.optional(s.string()) },
			{ unknownKeys: "error" },
		),
		component: Notice,
	},
	collapsible: {
		attributes: s.object({ title: s.string() }, { unknownKeys: "error" }),
		component: Collapsible,
	},
	item: {
		content: "none",
		attributes: s.object(
			{ page: s.string(), label: s.optional(s.string()) },
			{ unknownKeys: "error" },
		),
		component: Item,
	},
	sound: {
		content: "none",
		attributes: s.object({ src: s.string(), title: s.string() }, { unknownKeys: "error" }),
		component: Sound,
	},
	sortable: { attributes: NO_ATTRIBUTES, component: Sortable },
	"page-list": {
		content: "none",
		attributes: s.object(
			{ category: CATEGORIES, columns: s.optional(s.array(s.string())) },
			{ unknownKeys: "error" },
		),
		component: PageList,
	},
	"nav-box": {
		content: "none",
		attributes: s.object(
			{
				category: s.string(),
				title: s.optional(s.string()),
				groups: s.optional(s.array(s.string())),
			},
			{ unknownKeys: "error" },
		),
		component: NavBox,
	},
	map: {
		content: "none",
		attributes: s.object(
			{
				src: s.string(),
				alt: s.string(),
				markers: s.defaulted(
					s.array(s.object({ page: s.string(), x: PERCENT, y: PERCENT }, { unknownKeys: "error" })),
					[],
				),
			},
			{ unknownKeys: "error" },
		),
		component: WikiMap,
	},
} satisfies Record<string, WikiTag>;

/** The name of a tag of the package. */
export type ArticleTagName = keyof typeof ARTICLE_TAGS;

/**
 * Joins the package's tags and an app's. An app's tag replaces the package's of the same name, so a tag
 * the package gains later never changes pages that already use that name. An app's tag with no schema
 * takes no attributes, since its component would receive whatever a page's author wrote.
 *
 * @param tags - The app's tags
 * @returns Every tag a page may use
 */
export function joinTags(tags: Record<string, WikiTag>): Record<string, WikiTag> {
	let joined: Record<string, WikiTag> = { ...ARTICLE_TAGS };
	for (let [name, tag] of Object.entries(tags)) {
		joined[name] = { ...tag, attributes: tag.attributes ?? NO_ATTRIBUTES };
	}
	return joined;
}

/**
 * Whether a name still means the package's tag, whose attributes and children the renderer may read.
 *
 * @param tags - Every tag a page may use
 * @param name - The package's tag
 */
export function isPackageTag(tags: Record<string, WikiTag>, name: ArticleTagName): boolean {
	return tags[name] === ARTICLE_TAGS[name];
}
