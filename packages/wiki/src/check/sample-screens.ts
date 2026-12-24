/**
 * One of each kind of screen with everything in it. What templates receive is worked out from the data the
 * wiki really gives them, so the checker knows a new variable as soon as templates do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Article, Screen, ScreenFrame, ScreenLink } from "../contracts.js";

import { wikiTranslate } from "../localization/define.js";
import { en } from "../localization/en.js";

const LINK: ScreenLink = { label: "Page", href: "/page", current: false };

const FRAME: ScreenFrame = {
	name: "Wiki",
	home: "/",
	menu: [LINK],
	language: "en",
	languages: [{ ...LINK, language: "en" }],
	tools: { search: "/search", index: "/index", random: "/random" },
	license: { name: "License", href: "/license" },
	translate: wikiTranslate(en),
};

const ARTICLE: Article = {
	content: null,
	infobox: null,
	see: null,
	navBoxes: null,
	facts: [{ id: "fact", label: "Fact", value: "1" }],
	contents: [{ id: "a", text: "A", children: [{ id: "b", text: "B", children: [] }] }],
	description: "Text",
};

/** The screens, the page first. */
export const SAMPLE_SCREENS: [Screen, ...Screen[]] = [
	{
		...FRAME,
		template: "article",
		page: {
			slug: "page",
			language: "en",
			title: "Page",
			body: "",
			categories: [],
			aliases: [],
			spoiler: false,
			template: "variant",
			icon: "/icon.png",
			color: "#1d7a68",
			infobox: { images: [{ src: "/image.png" }], groups: [] },
			updatedAt: new Date(0),
		},
		article: ARTICLE,
		siblings: {
			title: "Group",
			href: "/group",
			items: ["before", "current", "after"].map((label) => ({
				label,
				href: `/${label}`,
				current: label === "current",
				icon: "/icon.png",
				language: "en",
			})),
		},
		categories: [LINK],
		linksHere: "/links",
	},
	{
		...FRAME,
		template: "index",
		title: "List",
		article: ARTICLE,
		articleLanguage: "en",
		query: "words",
		subject: LINK,
		groups: [
			{
				title: "A",
				entries: [{ label: "A", href: "/a", icon: "/icon.png", language: "en", excerpt: "Text" }],
			},
		],
		categories: [{ label: "Category", href: "/category", count: 1 }],
		next: "/next",
	},
	{
		...FRAME,
		template: "not-found",
		available: [{ ...LINK, language: "es" }],
	},
];
