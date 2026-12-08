/**
 * Every `/pkg` page as Markdown: the package index, a package's entry page, its API section,
 * each kind's list and each item. A page's `.md` twin and an `Accept: text/markdown` request
 * at its own address both read from here, so the two always agree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GuideEntry } from "~/app/services/docs";
import type { NavEntry, NavGroup, NavSection } from "~/app/services/navigation-tree";
import type { PackageKind, PackageSite } from "~/app/services/package-sites";

import {
	readComponentMarkdown,
	readGeneratedGuideMarkdown,
	readUiExportMarkdown,
	readUtilityMarkdown,
} from "~/app/services/catalogue-pages";
import {
	guideMarkdownHref,
	listGuides,
	listGuidesUsing,
	readEntryCopy,
	readGuide,
	sectionGuides,
} from "~/app/services/docs";
import { listGeneratedGuides } from "~/app/services/generated-guides";
import { filterIcons, listIcons } from "~/app/services/icons";
import {
	listComponentGroups,
	listUiExportGroups,
	listUtilityGroups,
} from "~/app/services/navigation";
import { catalogueKinds, KIND_TITLES, pkgMarkdownHref } from "~/app/services/package-sites";
import { listPackageGroups, readPackageReadme } from "~/app/services/packages";
import { isUiSubpath } from "~/app/services/ui-subpaths";
import { absoluteUrl } from "~/config/constants";

/** The heading a README's API section opens with; every package README has one. */
const API_HEADING = /^##\s+API\s*$/;

/** A Markdown heading line and its level, read outside a code fence. */
const HEADING = /^(#{1,6})\s/;

/** A line that opens or closes a fenced code block. */
const FENCE = /^\s*(```|~~~)/;

/** A README's source split at its `## API` section, each part as the text it was written as. */
export interface ReadmeSource {
	overview: string;
	/** The API section's body with its headings raised a level, or `null` without one. */
	api: string | null;
}

/**
 * Splits a README's source at its `## API` section, skipping headings inside code fences.
 * The overview drops the opening `# @sdxc/name`, which the page names itself.
 */
export function splitReadmeSource(source: string): ReadmeSource {
	let lines = source.split("\n");
	let fenced = false;
	let start = -1;
	let end = lines.length;

	for (let [index, line] of lines.entries()) {
		if (FENCE.test(line)) fenced = !fenced;
		if (fenced) continue;
		if (start === -1 && API_HEADING.test(line)) start = index;
		else if (start !== -1 && /^#{1,2}\s/.test(line)) {
			end = index;
			break;
		}
	}

	let withoutTitle = (part: string[]) => (part[0]?.startsWith("# ") ? part.slice(1) : part);
	if (start === -1) return { overview: withoutTitle(lines).join("\n").trim(), api: null };

	fenced = false;
	let api = lines.slice(start + 1, end).map((line) => {
		if (FENCE.test(line)) fenced = !fenced;
		if (fenced) return line;
		let match = HEADING.exec(line);
		return match && (match[1]?.length ?? 0) > 2 ? line.slice(1) : line;
	});

	return {
		overview: withoutTitle([...lines.slice(0, start), ...lines.slice(end)])
			.join("\n")
			.trim(),
		api: api.join("\n").trim(),
	};
}

/** One link line, pointing at the page's `.md` twin. */
function linkLine(title: string, markdownHref: string, description?: string): string {
	let link = `- [${title}](${absoluteUrl(markdownHref)})`;
	return description ? `${link}: ${description}` : link;
}

/** A sidebar entry as a link line; every `/pkg` page's twin is its address plus `.md`. */
function entryLine(entry: NavEntry): string {
	return linkLine(entry.title, `${entry.href}.md`, entry.description);
}

/** A guide as a link line, with the description its frontmatter states. */
function guideLine(guide: GuideEntry): string {
	return linkLine(guide.frontmatter.title, guideMarkdownHref(guide), guide.frontmatter.description);
}

/** Sidebar sections and groups as headed lists, for a kind's list page. */
function sectionsMarkdown(sections: Array<NavSection | NavGroup>): string[] {
	return sections.flatMap((section) => [
		`## ${section.title}`,
		"",
		...section.entries.map(entryLine),
		...("groups" in section
			? section.groups.flatMap((group) => [
					"",
					`### ${group.title}`,
					"",
					...group.entries.map(entryLine),
				])
			: []),
		"",
	]);
}

/** `/pkg` as Markdown: every package under its group. */
export function packagesMarkdown(): string {
	let lines = ["# Every package", ""];
	for (let group of listPackageGroups()) {
		lines.push(`## ${group.title}`, "");
		for (let entry of group.packages) {
			lines.push(linkLine(entry.name, pkgMarkdownHref.site(entry.directory), entry.description));
		}
		lines.push("");
	}
	return lines.join("\n");
}

/**
 * A package's entry page as Markdown: what it is and how to install it, where its site leads,
 * its hand-written entry copy when it has some, then every README section but the API.
 */
export async function siteMarkdown(site: PackageSite): Promise<string> {
	let { entry, name } = site;
	let readme = splitReadmeSource((await readPackageReadme(name)) ?? "");
	let copy = await readEntryCopy(name);

	let lines = [
		`# ${entry.name}`,
		"",
		`> ${entry.description}`,
		"",
		"```sh",
		`npm add ${[entry.name, ...entry.peers].join(" ")}`,
		"```",
		"",
		"## In this package's site",
		"",
		linkLine(KIND_TITLES.guides, pkgMarkdownHref.list(name, "guides")),
		...catalogueKinds(site).map((kind) =>
			linkLine(KIND_TITLES[kind], pkgMarkdownHref.list(name, kind)),
		),
		linkLine("API", pkgMarkdownHref.api(name), `Every export of ${entry.name}.`),
		"",
	];

	if (copy) lines.push(copy.trim(), "");
	if (readme.overview) lines.push(readme.overview, "");
	return lines.join("\n");
}

/** A package's API page as Markdown, or `null` for a README without an API section. */
export async function apiMarkdown(site: PackageSite): Promise<string | null> {
	let readme = splitReadmeSource((await readPackageReadme(site.name)) ?? "");
	if (readme.api === null) return null;
	return [`# ${site.entry.name} API`, "", readme.api, ""].join("\n");
}

/**
 * A kind's list page as Markdown. The gallery honours `?q=`, as its page does.
 *
 * @param search - The page's query string, which narrows the gallery.
 */
export async function listMarkdown(
	site: PackageSite,
	kind: PackageKind,
	search: URLSearchParams,
): Promise<string> {
	let heading = `# ${KIND_TITLES[kind]} — ${site.entry.name}`;

	if (kind === "guides") {
		let lines = [heading, ""];
		let generated = listGeneratedGuides(site.name);
		if (generated.length > 0) {
			lines.push(`## ${KIND_TITLES.guides}`, "");
			for (let guide of generated) {
				lines.push(
					linkLine(
						guide.title,
						pkgMarkdownHref.item(site.name, "guides", guide.slug),
						guide.summary,
					),
				);
			}
			lines.push("");
		}
		for (let section of await listGuides(site.name)) {
			lines.push(`## ${section.title}`, "", ...sectionGuides(section).map(guideLine), "");
		}
		let using = await listGuidesUsing(site.name);
		if (using.length > 0) {
			lines.push(`## Guides that use ${site.entry.name}`, "", ...using.map(guideLine), "");
		}
		return lines.join("\n");
	}

	if (kind === "gallery") {
		let query = search.get("q")?.trim() ?? "";
		let icons = filterIcons(listIcons(), query);
		return [
			heading,
			"",
			query ? `Icons matching “${query}”: ${icons.length}.` : `${icons.length} icons.`,
			"",
			...icons.map(
				(icon) =>
					`- \`${icon.name}\` — \`<${icon.component} />\`${icon.tags.length > 0 ? `: ${icon.tags.join(", ")}` : ""}`,
			),
			"",
		].join("\n");
	}

	let sections: Array<NavSection | NavGroup> = [];
	if (kind === "utilities") sections = await listUtilityGroups();
	if (kind === "components") sections = await listComponentGroups();
	if (isUiSubpath(kind)) sections = await listUiExportGroups([kind]);
	return [heading, "", ...sectionsMarkdown(sections)].join("\n");
}

/** One item of a kind as Markdown, or `null` when nothing answers to the slug. */
export async function itemMarkdown(
	site: PackageSite,
	kind: PackageKind,
	slug: string,
): Promise<string | null> {
	if (kind === "guides") {
		let written = await readGuide(site.name, slug);
		if (written !== null) return written;
		return site.name === "ui" ? await readGeneratedGuideMarkdown(slug) : null;
	}
	if (kind === "utilities") return await readUtilityMarkdown(slug);
	if (kind === "components") return await readComponentMarkdown(slug);
	if (isUiSubpath(kind)) return await readUiExportMarkdown(kind, slug);
	return null;
}
