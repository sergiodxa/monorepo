/**
 * The handwritten guides: the cross-package ones under `resources/docs` and each package
 * site's own under `resources/pkg/<name>`, their frontmatter held to one schema, the ordered
 * sections and groups every sidebar is drawn from, and the one address each guide answers on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { isSuccess } from "@sdxc/result";
import * as s from "remix/data-schema";

import { TAGS } from "~/app/services/content";
import routes from "~/routes/web";

/**
 * What every guide states about itself. `section` is written per file rather than
 * derived from the directory so a guide can be moved on disk without changing where
 * it reads in the sidebar.
 */
const frontmatterSchema = s.object({
	title: s.string(),
	description: s.string(),
	section: s.object({ title: s.string(), order: s.number() }),
	order: s.number(),
	/**
	 * A collapsible group inside the section, for a section long enough to fold, such as the
	 * macOS API guides by family; a guide without one is listed ahead of the section's groups.
	 */
	group: s.optional(s.object({ title: s.string(), order: s.number() })),
	lastUpdated: s.string(),
	/**
	 * What a reader knows after the guide, each finishing "you will know…", shown under the
	 * title; every guide lists three, so the list reads the same on every page.
	 */
	outcomes: s.array(s.string()).refine((list) => list.length === 3, "List three outcomes"),
});

export type GuideFrontmatter = s.InferOutput<typeof frontmatterSchema>;

/**
 * Hoisted so the sidebar's frontmatter-only read and a page's full parse agree. A
 * guide is written in the same vocabulary as the rest of the site's copy, so a tag a
 * landing section uses reads the same way inside a guide.
 */
export const MARKDOWN_OPTIONS = {
	frontmatter: frontmatterSchema,
	tags: TAGS,
} satisfies Markdown.Options;

/** Where the cross-package guides' glob keys start, and the prefix their slug is the rest of. */
const DOCS_PREFIX = "../../resources/docs/";

/** Where the package sites' glob keys start: the package directory, then the guide's slug. */
const PKG_PREFIX = "../../resources/pkg/";

/** The one file in a package's folder that is its entry page's copy rather than a guide. */
const ENTRY_FILE = "index.md";

const docsLoaders = import.meta.glob<string>("../../resources/docs/**/*.md", {
	query: "?raw",
	import: "default",
});

const pkgLoaders = import.meta.glob<string>("../../resources/pkg/*/**/*.md", {
	query: "?raw",
	import: "default",
});

/**
 * Where a guide lives: `null` for a guide that spans packages, under `/docs`, or the package
 * directory whose site holds it, under `/pkg/<name>/guides`.
 */
export type GuideSite = string | null;

/** One guide, as the sidebar and the hub list it. */
export interface GuideEntry {
	site: GuideSite;
	/** The path under its site, e.g. `conventions/naming` or `macos/ai`. */
	slug: string;
	frontmatter: GuideFrontmatter;
}

/** A collapsible run of guides inside a section, such as one family of macOS APIs. */
export interface GuideGroup {
	title: string;
	order: number;
	guides: GuideEntry[];
}

/** A titled run of guides, in the order they are meant to be read, then its groups. */
export interface GuideSection {
	title: string;
	order: number;
	guides: GuideEntry[];
	groups: GuideGroup[];
}

/** One guide file: the site and slug it answers on, and how to read it. */
interface GuideFile {
	site: GuideSite;
	slug: string;
	load: () => Promise<string>;
}

/**
 * Every guide file, the cross-package guides first. Read per call, because work in the
 * worker's global scope fails upload validation.
 */
function guideFiles(): GuideFile[] {
	let files: GuideFile[] = Object.entries(docsLoaders).map(([path, load]) => ({
		site: null,
		slug: path.slice(DOCS_PREFIX.length).replace(/\.md$/, ""),
		load,
	}));

	for (let [path, load] of Object.entries(pkgLoaders)) {
		let [site = "", ...rest] = path.slice(PKG_PREFIX.length).split("/");
		let file = rest.join("/");
		if (file === ENTRY_FILE) continue;
		files.push({ site, slug: file.replace(/\.md$/, ""), load });
	}

	return files;
}

/**
 * Every guide of one site, grouped into sections ordered by `section.order`, each section's
 * own guides by their `order`, then its groups by `group.order` with their guides by `order`.
 *
 * @param site - `null` for the cross-package guides under `/docs`, or a package directory.
 */
export async function listGuides(site: GuideSite): Promise<GuideSection[]> {
	let sections = new Map<string, GuideSection>();

	for (let file of guideFiles()) {
		if (file.site !== site) continue;

		let parsed = Markdown.frontmatter(await file.load(), MARKDOWN_OPTIONS);
		if (!isSuccess(parsed)) continue;

		let { frontmatter } = parsed.data;
		let entry: GuideEntry = { site, slug: file.slug, frontmatter };

		let section = sections.get(frontmatter.section.title);
		if (!section) {
			section = {
				title: frontmatter.section.title,
				order: frontmatter.section.order,
				guides: [],
				groups: [],
			};
			sections.set(frontmatter.section.title, section);
		}

		let groupOf = frontmatter.group;
		if (!groupOf) {
			section.guides.push(entry);
			continue;
		}

		let group = section.groups.find((candidate) => candidate.title === groupOf.title);
		if (!group) {
			group = { title: groupOf.title, order: groupOf.order, guides: [] };
			section.groups.push(group);
		}
		group.guides.push(entry);
	}

	let byOrder = (a: GuideEntry, b: GuideEntry) => a.frontmatter.order - b.frontmatter.order;
	for (let section of sections.values()) {
		section.guides.sort(byOrder);
		section.groups.sort((a, b) => a.order - b.order);
		for (let group of section.groups) group.guides.sort(byOrder);
	}

	return Array.from(sections.values()).sort((a, b) => a.order - b.order);
}

/** A section's guides in reading order: its own first, then each group's. */
export function sectionGuides(section: GuideSection): GuideEntry[] {
	return [...section.guides, ...section.groups.flatMap((group) => group.guides)];
}

/** The package directories whose site holds guides of its own, in alphabetical order. */
export function listGuideSites(): string[] {
	let sites = new Set<string>();
	for (let file of guideFiles()) if (file.site !== null) sites.add(file.site);
	return Array.from(sites).sort();
}

/**
 * Every guide on the site in reading order: the cross-package guides under `/docs`, then each
 * package site's own. Search, the sitemap, the feed, `llms.txt` and MCP enumerate this list.
 */
export async function listEveryGuide(): Promise<GuideEntry[]> {
	let guides: GuideEntry[] = [];
	for (let site of [null, ...listGuideSites()]) {
		for (let section of await listGuides(site)) guides.push(...sectionGuides(section));
	}
	return guides;
}

/** The address a guide answers on: `/docs/<slug>`, or `/pkg/<name>/guides/<slug>`. */
export function guideHref(guide: Pick<GuideEntry, "site" | "slug">): string {
	if (guide.site === null) return routes.docs.show.href({ slug: guide.slug });
	return routes.pkg.item.href({ name: guide.site, kind: "guides", slug: guide.slug });
}

/** The `.md` twin of {@link guideHref}. */
export function guideMarkdownHref(guide: Pick<GuideEntry, "site" | "slug">): string {
	if (guide.site === null) return routes.docs.show.href({ slug: guide.slug, format: "md" });
	return routes.pkg.item.href({ name: guide.site, kind: "guides", slug: guide.slug, format: "md" });
}

/** Where a guide's file is read on GitHub, which is what its `Open` menu points at. */
export function guideSourceUrl(guide: Pick<GuideEntry, "site" | "slug">): string {
	let base = "https://github.com/sergiodxa/monorepo/blob/main/apps/sdxc-site/resources/";
	if (guide.site === null) return `${base}docs/${guide.slug}.md`;
	return `${base}pkg/${guide.site}/${guide.slug}.md`;
}

/** The source of one guide, or `null` when no file answers to that site and slug. */
export async function readGuide(site: GuideSite, slug: string): Promise<string | null> {
	let load =
		site === null
			? docsLoaders[`${DOCS_PREFIX}${slug}.md`]
			: pkgLoaders[`${PKG_PREFIX}${site}/${slug}.md`];
	if (!load || (site !== null && slug === "index")) return null;
	return await load();
}

const entryLoaders = import.meta.glob<string>("../../resources/pkg/*/index.md", {
	query: "?raw",
	import: "default",
});

/**
 * The hand-written copy a package's entry page opens with, from `resources/pkg/<name>/index.md`,
 * or `null` for a package whose entry page is drawn from its manifest and guides alone.
 */
export async function readEntryCopy(name: string): Promise<string | null> {
	let load = entryLoaders[`${PKG_PREFIX}${name}/${ENTRY_FILE}`];
	return load ? await load() : null;
}

/**
 * The cross-package guides that use a package: each imports `@sdxc/<name>` or one of its
 * entry points in a code sample, or links to its site. A package site lists them after its
 * own guides, linking to their `/docs` address.
 *
 * @param name - The package's directory, the segment its site answers under `/pkg`.
 */
export async function listGuidesUsing(name: string): Promise<GuideEntry[]> {
	let imports = [`"@sdxc/${name}"`, `"@sdxc/${name}/`, `'@sdxc/${name}'`, `'@sdxc/${name}/`];
	let links = [`](/pkg/${name})`, `](/pkg/${name}/`, `](/pkg/${name}#`];
	let guides: GuideEntry[] = [];

	for (let section of await listGuides(null)) {
		for (let guide of sectionGuides(section)) {
			let source = (await readGuide(null, guide.slug)) ?? "";
			if ([...imports, ...links].some((needle) => source.includes(needle))) guides.push(guide);
		}
	}

	return guides;
}

/**
 * One line per guide section, saying what the section gets a reader, for the hub's cards.
 * Keyed by the `section.title` the guides' frontmatter names.
 */
const SECTION_DESCRIPTIONS: Readonly<Record<string, string>> = {
	"Getting started":
		"What the collection is, how it fits together, and a first app built and deployed.",
	"Packages à la carte":
		"Install a few packages into a project you already have, with or without Remix.",
	Recipes: "Whole features end to end: a blog, a contact form, API keys, paging on an outage.",
	"The sdxc command": "Start a project, inspect and check it, run its commands and deploy it.",
	"Generate files": "One guide per sdxc make kind: where each file goes and how to fill it in.",
	Conventions: "The rules every package keeps: results over throws, naming, logging, validation.",
	"Routing & forms": "Wire the router, validate input, translate pages and serve them to crawlers.",
	Interface: "Build pages with remix/component: landings, search, shortcuts and calendars.",
	"Visual novels":
		"Write, test and play a visual novel: scenes, saves, interactions, extensions and the player.",
	"Desktop apps":
		"Build, sign and ship a Mac app from a Remix router: menus, windows, storage and macOS services.",
	"macOS APIs":
		"One guide per native module: what each macOS API does, how to call it, and its patterns.",
	"HTTP APIs": "JSON APIs with problem details, OpenAPI, typed clients and safe writes.",
	"Sign-in & access": "OpenID Connect, passkeys, two-factor, tokens, SSO and permissions.",
	Security: "Webhooks, headers, signatures and keeping bots and abuse out.",
	"Data & billing": "Tables, queries, caching, search, flags and charging for your app.",
	"Jobs, email & alerts": "Background jobs and cron, sending and reading mail, and notifications.",
	"File & data formats":
		"CSV, JSON Lines, ZIP, CBOR, JSON Pointer and other formats to read and write.",
	Markdown:
		"A markdown pipeline with plugins, emoji shortcodes, variables, live regions and embeds.",
	"Feeds & federation": "RSS, Atom, calendar feeds, IndieWeb and ActivityPub.",
	"Images & documents": "Social cards, QR codes, charts, diagrams, math, PDFs and ebooks.",
	"Testing & monitoring":
		"Tests, specs, budgets, CI, then logs, health checks and costs in production.",
	"Command lines": "Your app's command line, your own tools, and configuration files.",
	"Agents & MCP": "Expose your app over MCP, call other servers, and bridge older clients.",
	Releases: "How releases are numbered, what breaks between them, and the license.",
};

/**
 * The line the hub shows under a section, or the section's first guide's description when
 * no line is written for it yet, so a new section still reads as a sentence.
 *
 * @param section - The section as {@link listGuides} returns it.
 */
export function describeSection(section: GuideSection): string {
	return SECTION_DESCRIPTIONS[section.title] ?? section.guides.at(0)?.frontmatter.description ?? "";
}

/**
 * The path a newcomer reads first: the guides of the earliest section, in order. The hub
 * draws them as its "Start here" cards and the 404 offers them as places to begin.
 */
export async function listStartGuides(): Promise<GuideEntry[]> {
	let first = (await listGuides(null)).at(0);
	return first ? sectionGuides(first) : [];
}

/**
 * Whether every section has its own line on the hub, so a section added without one is
 * caught by a test rather than read off its first guide.
 */
export function hasSectionDescription(title: string): boolean {
	return Object.hasOwn(SECTION_DESCRIPTIONS, title);
}
