/**
 * Every generated page of the two catalogues as one list — each `@sdxc/u` utility, then the
 * `@sdxc/ui` theme contract and Foundations guides, components and subpath exports — with
 * the markdown twin each one answers on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import {
	componentMarkdown,
	foundationsMarkdown,
	themeMarkdown,
	uiExportMarkdown,
	utilityMarkdown,
} from "~/app/services/catalogue-markdown";
import { listComponents, readComponent } from "~/app/services/components";
import { listGeneratedGuides } from "~/app/services/generated-guides";
import { componentGroupTitle } from "~/app/services/navigation";
import { pkgHref, pkgMarkdownHref } from "~/app/services/package-sites";
import { readTheme, THEMING_SLUG } from "~/app/services/theming";
import { listUiExports, readUiExport } from "~/app/services/ui-exports";
import { isUiSubpath, UI_SUBPATH_TITLES, UI_SUBPATHS } from "~/app/services/ui-subpaths";
import { listUtilityFamilies, readUtility } from "~/app/services/utilities";
import { listUtilityExamples } from "~/app/services/utility-examples";
import { findFoundations, FOUNDATIONS } from "~/resources/content/foundations";

/** Where the packages' sources are read on GitHub, which every page's `Open` menu links. */
export const CATALOGUE_SOURCE_BASE = "https://github.com/sergiodxa/monorepo/blob/main/packages/";

/** What every catalogue page carries, whichever tree it lives in. */
interface CataloguePageFields {
	title: string;
	/** The package the page documents, as it is imported. */
	package: "@sdxc/u" | "@sdxc/ui";
	/**
	 * The band it is listed under within its package: a utility family such as `layout`,
	 * or `Components`, `Mixins`, `Behaviors` and so on.
	 */
	section: string;
	summary: string;
	href: string;
	/** The page's `.md` twin, which is what an agent reads it from. */
	markdownHref: string;
}

/** An `@sdxc/u` utility's page, under `/pkg/u/utilities`. */
interface UtilityPage extends CataloguePageFields {
	kind: "utility";
	params: { utility: string };
}

/** A component's page, under `/pkg/ui/components`. */
interface ComponentPage extends CataloguePageFields {
	kind: "component";
	params: { component: string };
}

/** The theme contract's or a namespace's Foundations page, under `/pkg/ui/guides`. */
interface GuidePage extends CataloguePageFields {
	kind: "guide";
	params: { name: string; slug: string };
}

/** An `@sdxc/ui` subpath export's page, under `/pkg/ui/<subpath>`. */
interface ExportPage extends CataloguePageFields {
	kind: "export";
	params: { subpath: string; slug: string };
}

/**
 * One catalogue page. `kind` is also the MCP resource template it answers on, and `params` are
 * what that template builds the page's URI from.
 */
export type CataloguePage = UtilityPage | ComponentPage | GuidePage | ExportPage;

/**
 * Every page, in the order the sidebars list them: the utilities by family, then the
 * theme contract and each namespace's Foundations, the components by namespace, then each
 * `@sdxc/ui` subpath's exports.
 */
export async function listCataloguePages(): Promise<CataloguePage[]> {
	let pages: CataloguePage[] = [];

	for (let family of await listUtilityFamilies()) {
		for (let entry of family.utilities) {
			let reference = await readUtility(entry.name);
			let property = reference?.property ?? entry.name;
			pages.push({
				title: property === entry.name ? entry.name : `${property} (${entry.name})`,
				package: "@sdxc/u",
				kind: "utility",
				section: family.name,
				summary: reference?.summary ?? "",
				params: { utility: entry.name },
				href: pkgHref.item("u", "utilities", entry.name),
				markdownHref: pkgMarkdownHref.item("u", "utilities", entry.name),
			});
		}
	}

	for (let guide of listGeneratedGuides("ui")) {
		pages.push({
			title: guide.title,
			package: "@sdxc/ui",
			kind: "guide",
			section: "Guides",
			summary: guide.summary,
			params: { name: "ui", slug: guide.slug },
			href: pkgHref.item("ui", "guides", guide.slug),
			markdownHref: pkgMarkdownHref.item("ui", "guides", guide.slug),
		});
	}

	let components = await listComponents();
	for (let foundations of FOUNDATIONS) {
		for (let entry of components.filter((component) => component.module === foundations.module)) {
			let reference = await readComponent(entry.slug);
			pages.push({
				title: entry.name,
				package: "@sdxc/ui",
				kind: "component",
				section: componentGroupTitle(entry.module),
				summary: reference?.summary ?? "",
				params: { component: entry.slug },
				href: pkgHref.item("ui", "components", entry.slug),
				markdownHref: pkgMarkdownHref.item("ui", "components", entry.slug),
			});
		}
	}

	for (let subpath of UI_SUBPATHS) {
		for (let entry of await listUiExports(subpath)) {
			let reference = await readUiExport(subpath, entry.slug);
			pages.push({
				title: entry.name,
				package: "@sdxc/ui",
				kind: "export",
				section: UI_SUBPATH_TITLES[subpath],
				summary: reference?.summary ?? "",
				params: { subpath, slug: entry.slug },
				href: pkgHref.item("ui", subpath, entry.slug),
				markdownHref: pkgMarkdownHref.item("ui", subpath, entry.slug),
			});
		}
	}

	return pages;
}

/**
 * The markdown twin of a page under `/pkg/u/utilities`.
 *
 * @param utility - The utility's exported name, as the URL carries it.
 * @returns The page as markdown, or `null` when the catalogue publishes no such name.
 */
export async function readUtilityMarkdown(utility: string): Promise<string | null> {
	let reference = await readUtility(utility);
	if (reference === null) return null;
	return utilityMarkdown(reference, await listUtilityExamples(utility));
}

/**
 * The markdown twin of a page under `/pkg/ui/components`.
 *
 * @param component - The segment the URL carries.
 * @returns The page as markdown, or `null` when nothing is published under that segment.
 */
export async function readComponentMarkdown(component: string): Promise<string | null> {
	let reference = await readComponent(component);
	return reference === null ? null : componentMarkdown(reference);
}

/**
 * The markdown twin of a generated guide under `/pkg/ui/guides`: the theme contract or one
 * namespace's Foundations.
 *
 * @param slug - The segment the URL carries.
 * @returns The page as markdown, or `null` when no generated guide answers to it.
 */
export async function readGeneratedGuideMarkdown(slug: string): Promise<string | null> {
	if (slug === THEMING_SLUG) return themeMarkdown(await readTheme());
	let foundations = findFoundations(slug);
	return foundations === null ? null : foundationsMarkdown(foundations);
}

/**
 * The markdown twin of a page under `/pkg/ui/<subpath>`.
 *
 * @param subpath - The subpath segment, which may name nothing the package publishes.
 * @param slug - The export's name in kebab case.
 * @returns The page as markdown, or `null` when the subpath publishes no such export.
 */
export async function readUiExportMarkdown(subpath: string, slug: string): Promise<string | null> {
	if (!isUiSubpath(subpath)) return null;

	let reference = await readUiExport(subpath, slug);
	return reference === null ? null : uiExportMarkdown(reference);
}
