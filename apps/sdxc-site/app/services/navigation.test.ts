/**
 * Tests for the documentation's sidebars. `/docs`, the package index and each package's site
 * draw their own tree and the pager reads that same tree, so these assertions keep a reader
 * stepping forward inside the site they are reading.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { findNeighbours } from "@sdxc/ui/docs";
import { describe, expect, test } from "vitest";

import {
	buildGuidesNav,
	buildPackageSiteNav,
	buildPackagesNav,
	flattenNav,
	toDocsTree,
} from "~/app/services/navigation";
import { findPackageSite } from "~/app/services/package-sites";

/** The sidebar of one package's site, for a package the registry is known to hold. */
async function siteNav(name: string) {
	let site = findPackageSite(name);
	if (site === null) throw new Error(`No site for ${name}`);
	return await buildPackageSiteNav(site);
}

describe("buildGuidesNav", () => {
	test("holds the guides and nothing from the package reference", async () => {
		let flat = flattenNav(await buildGuidesNav());

		expect(flat.length).toBeGreaterThan(0);
		for (let entry of flat) expect(entry.href).toMatch(/^\/docs\//);
	});
});

describe("buildPackagesNav", () => {
	test("lists every package, catalogues included, titled as they are installed", async () => {
		let tree = await buildPackagesNav();
		let [index, ...groups] = tree.sections;
		let entries = groups.flatMap((section) => section.entries);

		expect(index?.entries).toEqual([{ title: "Every package", href: "/pkg" }]);
		expect(entries.length).toBeGreaterThan(0);

		for (let entry of entries) {
			expect(entry.title).toMatch(/^@sdxc\/[a-z0-9-]+$/);
			expect(entry.href).toBe(`/pkg/${entry.title.replace(/^@sdxc\//, "")}`);
		}
		expect(entries).not.toContainEqual({ title: "sdxc", href: "/pkg/sdxc" });

		let titles = entries.map((entry) => entry.title);
		expect(titles).toContain("@sdxc/u");
		expect(titles).toContain("@sdxc/ui");
	});
});

describe("buildPackageSiteNav", () => {
	test("opens every site on its overview and its guides, and ends on its API", async () => {
		for (let name of ["u", "ui", "desktop", "icons", "result"]) {
			let tree = await siteNav(name);
			expect(tree.sections.at(0)?.entries).toEqual([
				{ title: "Overview", href: `/pkg/${name}` },
				{ title: "Guides", href: `/pkg/${name}/guides` },
			]);
			expect(tree.sections.at(-1)?.entries).toEqual([{ title: "API", href: `/pkg/${name}/api` }]);
			for (let entry of flattenNav(tree))
				expect(entry.href).toMatch(new RegExp(`^/pkg/${name}(/|$)`));
		}
	});

	test("files @sdxc/u's utilities under their thirteen families", async () => {
		let tree = await siteNav("u");
		let utilities = tree.sections.find((section) => section.title === "Utilities");

		expect(utilities?.entries).toEqual([{ title: "All utilities", href: "/pkg/u/utilities" }]);
		expect(utilities?.groups).toHaveLength(13);
		for (let group of utilities?.groups ?? []) {
			for (let entry of group.entries) expect(entry.href).toMatch(/^\/pkg\/u\/utilities\//);
		}
	});

	test("lists @sdxc/ui's theming and every Foundations page among its guides", async () => {
		let tree = await siteNav("ui");
		let guides = tree.sections.find((section) => section.title === "Guides")?.entries ?? [];

		expect(guides.at(0)).toEqual({ title: "Theming", href: "/pkg/ui/guides/theming" });
		for (let slug of [
			"foundations",
			"landing-foundations",
			"docs-foundations",
			"blog-foundations",
		]) {
			expect(guides.map((entry) => entry.href)).toContain(`/pkg/ui/guides/${slug}`);
		}
	});

	test("follows @sdxc/ui's components with each subpath they are built from", async () => {
		let tree = await siteNav("ui");

		expect(tree.sections.map((section) => section.title)).toEqual([
			"@sdxc/ui",
			"Guides",
			"Components",
			"Landing",
			"Docs",
			"Chat",
			"Color",
			"App",
			"Video",
			"Commerce",
			"Audio",
			"Map",
			"Travel",
			"Finance",
			"Schedule",
			"Blog",
			"Reading",
			"Personal",
			"Mixins",
			"Behaviors",
			"Animations",
			"Styles",
			"Reference",
		]);
		expect(tree.sections.find((section) => section.title === "Mixins")?.entries).toContainEqual({
			title: "hotkey",
			href: "/pkg/ui/mixins/hotkey",
		});
	});

	test("lists each guide of @sdxc/pixel-art, the drawing one first", async () => {
		let tree = await siteNav("pixel-art");
		let guides = tree.sections.find((section) => section.title === "Pixel art")?.entries ?? [];

		expect(guides.map((entry) => entry.href)).toEqual([
			"/pkg/pixel-art/guides/drawing",
			"/pkg/pixel-art/guides/game-sprites",
			"/pkg/pixel-art/guides/maps-and-text",
			"/pkg/pixel-art/guides/from-images",
			"/pkg/pixel-art/guides/json-format",
		]);
	});

	test("folds the macOS guides into their six families", async () => {
		let tree = await siteNav("desktop");
		let macos = tree.sections.find((section) => section.title === "macOS APIs");

		expect(macos?.groups.map((group) => group.title)).toEqual([
			"App and windows",
			"Files and storage",
			"System and devices",
			"Notifications and Siri",
			"Personal data and places",
			"Media and intelligence",
		]);
		expect(macos?.groups.flatMap((group) => group.entries)).toHaveLength(48);
	});
});

describe("namespace groups", () => {
	test("lists each namespace's components apart from the general ones", async () => {
		let tree = await siteNav("ui");
		let titles = (section: string) =>
			tree.sections.find((entry) => entry.title === section)?.entries.map((entry) => entry.title) ??
			[];

		expect(titles("Schedule")).toEqual([
			"Agenda",
			"DayStrip",
			"FreeBusy",
			"MonthView",
			"TimeGrid",
			"YearView",
		]);
		expect(titles("Blog")).toEqual([
			"ArchiveList",
			"ArticleLayout",
			"AuthorCard",
			"Backlinks",
			"BlogMasthead",
			"CommentThread",
			"GrowthStage",
			"LinkGraph",
			"LinkHost",
			"NewsletterForm",
			"PostByline",
			"PostEntry",
			"PostStream",
			"SeriesNav",
			"TagCloud",
			"TagList",
			"Widget",
		]);
		expect(titles("Reading")).toEqual([
			"BookCover",
			"BookProse",
			"Bookshelf",
			"MarginEntry",
			"ProgressTrack",
			"ReaderSettings",
			"ReadingProgress",
			"SerialContents",
		]);
		expect(titles("Personal")).toEqual([
			"CatalogueCard",
			"ChangeLog",
			"ContactSheet",
			"CrossRefs",
			"Guestbook",
			"NowPage",
			"RecipeCard",
			"SpecimenTray",
			"Wall",
		]);
		expect(titles("Components")).toEqual(
			expect.arrayContaining(["FilterLinks", "Pager", "SpecimenLabel", "SegmentedMeter"]),
		);
		expect(titles("Landing")).toEqual(
			expect.arrayContaining(["LandingHero", "FlowDiagram", "LandingSection", "SiteHeader"]),
		);
		expect(titles("Docs")).toEqual(expect.arrayContaining(["DocsLayout", "DocsNav", "Steps"]));
		expect(titles("Docs")).not.toContain("TableOfContents");
		expect(titles("Components")).toEqual(
			expect.arrayContaining(["TableOfContents", "CodeBlock", "Callout", "AnchorHeading"]),
		);
		expect(titles("Chat")).toEqual(
			expect.arrayContaining([
				"Activity",
				"Composer",
				"ComposerSubmit",
				"Message",
				"MessageGroup",
				"MessageScroller",
				"ReactionBar",
				"TypingIndicator",
			]),
		);
		expect(titles("Color")).toEqual(expect.arrayContaining(["ColorPicker", "ColorWheel"]));
		expect(titles("App")).toEqual(expect.arrayContaining(["Chart", "Table", "Toast"]));
		expect(titles("Video")).toEqual([
			"EpisodeList",
			"ReelFeed",
			"StoryRing",
			"StoryViewer",
			"TimecodeStrip",
			"TitleHero",
			"VideoCard",
			"VideoPlayer",
			"VideoShelf",
		]);
		expect(titles("Audio")).toEqual([
			"Equalizer",
			"MediaTile",
			"PlayerBar",
			"QueueList",
			"RecordShelf",
			"SleeveStack",
			"TrackList",
		]);
		expect(
			["Landing", "Docs", "Chat", "Color", "App"].map((section) => titles(section).length),
		).toEqual([51, 19, 13, 7, 52]);
		expect(titles("Components")).toEqual(
			expect.arrayContaining(["Accordion", "CtaGroup", "DialogDismiss", "Sidebar"]),
		);
		expect(titles("Components")).not.toContain("LandingSection");
		expect(titles("Components")).not.toContain("DocsLayout");
	});
});

describe("toDocsTree", () => {
	test("keeps every entry in the order the sidebar draws it", async () => {
		let tree = await siteNav("ui");
		let pages = findOrder(toDocsTree(tree));

		expect(pages).toEqual(flattenNav(tree).map((entry) => entry.href));
	});
});

describe("findNeighbours over a converted tree", () => {
	test("leaves the first page without a previous and the last without a next", async () => {
		let tree = await buildGuidesNav();
		let flat = flattenNav(tree);

		expect(findNeighbours(toDocsTree(tree), flat.at(0)?.href ?? "").previous).toBeNull();
		expect(findNeighbours(toDocsTree(tree), flat.at(-1)?.href ?? "").next).toBeNull();
	});

	test("keeps the pager inside the section being read", async () => {
		let tree = await buildGuidesNav();
		let section = tree.sections.find((candidate) => candidate.entries.length > 1);
		let last = section?.entries.at(-1);

		expect(last).toBeDefined();
		let { next, previous } = findNeighbours(toDocsTree(tree), last?.href ?? "", {
			boundary: "section",
		});
		expect(previous?.section).toBe(section?.title);
		expect(next === null || next.section === section?.title).toBe(true);
	});

	test("reports neither neighbour for a path the tree has no entry for", async () => {
		let tree = toDocsTree(await buildGuidesNav());

		expect(findNeighbours(tree, "/docs")).toEqual({ previous: null, next: null });
	});
});

/** Every page href in a converted tree, depth first, which is the order the pager reads. */
function findOrder(tree: ReturnType<typeof toDocsTree>): string[] {
	return tree.sections.flatMap((section) =>
		section.items.flatMap((item) => [
			...(item.href ? [item.href] : []),
			...(item.items ?? []).flatMap((child) => (child.href ? [child.href] : [])),
		]),
	);
}
