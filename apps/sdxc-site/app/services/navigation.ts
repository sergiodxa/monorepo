/**
 * The sidebars the documentation reads in: the cross-package guides under `/docs`, every
 * package under `/pkg`, and each package's own site under `/pkg/<name>`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CatalogueEntry, ComponentModule } from "~/app/services/components";
import type { GuideEntry, GuideSection } from "~/app/services/docs";
import type { NavEntry, NavGroup, NavSection, NavTree } from "~/app/services/navigation-tree";
import type { PackageKind, PackageSite } from "~/app/services/package-sites";
import type { UiSubpath } from "~/app/services/ui-subpaths";

import { listComponentListings, listComponents } from "~/app/services/components";
import { guideHref, listGuides } from "~/app/services/docs";
import { listGeneratedGuides } from "~/app/services/generated-guides";
import { toHeadline } from "~/app/services/headline";
import { catalogueKinds, KIND_TITLES, pkgHref } from "~/app/services/package-sites";
import { listPackageGroups } from "~/app/services/packages";
import { listUiExports } from "~/app/services/ui-exports";
import { isUiSubpath, UI_SUBPATH_TITLES, UI_SUBPATHS } from "~/app/services/ui-subpaths";
import { listUtilityFamilies } from "~/app/services/utilities";
import routes from "~/routes/web";

/** The section the changelog is read under, which the guides beside it already declare. */
const RELEASES_SECTION = "Releases";

/**
 * The cross-package guides under `/docs`, under the sections their frontmatter files them in.
 * Every builder here reads per call, because work in the worker's global scope fails upload
 * validation.
 */
export async function buildGuidesNav(): Promise<NavTree> {
	let sections = await listGuides(null);

	return {
		label: "Documentation",
		href: routes.docs.index.href(),
		sections: sections.map((section) => {
			let navSection = guideNavSection(section);
			if (section.title === RELEASES_SECTION) {
				navSection.entries.push({ title: "Changelog", href: routes.docs.changelog.href() });
			}
			return navSection;
		}),
	};
}

/** One guide section as the sidebar draws it: its own guides, then each group to fold. */
function guideNavSection(section: GuideSection): NavSection {
	let toEntry = (guide: GuideEntry): NavEntry => ({
		title: guide.frontmatter.title,
		href: guideHref(guide),
	});

	return {
		title: section.title,
		entries: section.guides.map(toEntry),
		groups: section.groups.map((group) => ({
			title: group.title,
			entries: group.guides.map(toEntry),
		})),
	};
}

/** Every package under the group the taxonomy files it in, each linking to its own site. */
export async function buildPackagesNav(): Promise<NavTree> {
	let groups = listPackageGroups().map((group) => ({
		title: group.title,
		entries: group.packages.map((entry) => ({
			title: entry.name,
			href: pkgHref.site(entry.directory),
		})),
		groups: [],
	}));

	return {
		label: "Packages",
		href: pkgHref.index(),
		sections: [
			{
				title: "Packages",
				entries: [{ title: "Every package", href: pkgHref.index() }],
				groups: [],
			},
			...groups.filter((group) => group.entries.length > 0),
		],
	};
}

/**
 * One package's site, in the order a reader takes it: the entry page and the guides list,
 * the package's own guides by section and group, each catalogue kind, then the API.
 */
export async function buildPackageSiteNav(site: PackageSite): Promise<NavTree> {
	let { name } = site;
	let guideSections = (await listGuides(name)).map(guideNavSection);
	let generated = listGeneratedGuides(name);

	if (generated.length > 0) {
		guideSections.unshift({
			title: KIND_TITLES.guides,
			entries: generated.map((guide) => ({
				title: guide.title,
				href: pkgHref.item(name, "guides", guide.slug),
			})),
			groups: [],
		});
	}

	let catalogue: NavSection[] = [];
	for (let kind of catalogueKinds(site)) catalogue.push(...(await kindNavSections(name, kind)));

	return {
		label: site.entry.name,
		href: pkgHref.site(name),
		sections: [
			{
				title: site.entry.name,
				entries: [
					{ title: "Overview", href: pkgHref.site(name) },
					{ title: KIND_TITLES.guides, href: pkgHref.list(name, "guides") },
				],
				groups: [],
			},
			...guideSections,
			...catalogue,
			{ title: "Reference", entries: [{ title: "API", href: pkgHref.api(name) }], groups: [] },
		],
	};
}

/**
 * The sidebar sections of one catalogue kind, each opening on the kind's list page: the
 * utilities by family, the components by namespace, each `@sdxc/ui` subpath's exports, and
 * the icon gallery.
 */
async function kindNavSections(name: string, kind: PackageKind): Promise<NavSection[]> {
	let list = { title: `All ${KIND_TITLES[kind].toLowerCase()}`, href: pkgHref.list(name, kind) };

	if (kind === "utilities") {
		return [{ title: KIND_TITLES.utilities, entries: [list], groups: await listUtilityGroups() }];
	}
	if (kind === "components") {
		let [first, ...rest] = await listComponentGroups();
		if (!first) return [];
		return [{ ...first, entries: [list, ...first.entries] }, ...rest];
	}
	if (kind === "gallery") {
		return [{ title: "Icons", entries: [{ title: "Gallery", href: list.href }], groups: [] }];
	}
	if (isUiSubpath(kind)) {
		let entries = (await listUiExports(kind)).map((entry) => ({
			title: entry.name,
			href: pkgHref.item(name, kind, entry.slug),
		}));
		return [{ title: UI_SUBPATH_TITLES[kind], entries: [list, ...entries], groups: [] }];
	}
	return [];
}

/** Each utility family as one collapsible group, named after the subpath it is imported from. */
export async function listUtilityGroups(): Promise<NavGroup[]> {
	let families = await listUtilityFamilies();

	return families.map((family) => ({
		title: family.name,
		entries: family.utilities.map((utility) => ({
			title: utility.name,
			href: pkgHref.item("u", "utilities", utility.name),
		})),
	}));
}

/** How the tree titles each folder of components, in the order it lists them. */
const COMPONENT_GROUPS: Array<{ module: ComponentModule; title: string }> = [
	{ module: "components", title: "Components" },
	{ module: "landing", title: "Landing" },
	{ module: "docs", title: "Docs" },
	{ module: "chat", title: "Chat" },
	{ module: "color", title: "Color" },
	{ module: "app", title: "App" },
	{ module: "video", title: "Video" },
	{ module: "commerce", title: "Commerce" },
	{ module: "audio", title: "Audio" },
	{ module: "map", title: "Map" },
	{ module: "travel", title: "Travel" },
	{ module: "finance", title: "Finance" },
	{ module: "schedule", title: "Schedule" },
	{ module: "blog", title: "Blog" },
	{ module: "reading", title: "Reading" },
	{ module: "personal", title: "Personal" },
];

/**
 * One section per `@sdxc/ui` namespace, the general components first, so a reader
 * assembling a landing, a docs site or a dashboard finds that kit in one list.
 */
export async function listComponentGroups(): Promise<NavSection[]> {
	let components = await listComponents();
	return COMPONENT_GROUPS.map(({ module, title }) => ({
		title,
		entries: components.filter((entry) => entry.module === module).map(componentNavEntry),
		groups: [],
	}));
}

/** The title the tree gives a folder of components, which its pages are filed under. */
export function componentGroupTitle(module: ComponentModule): string {
	return COMPONENT_GROUPS.find((group) => group.module === module)?.title ?? "Components";
}

/** A component's link in the tree, titled with the name it is imported by. */
function componentNavEntry(entry: CatalogueEntry): NavEntry {
	return { title: entry.name, href: pkgHref.item("ui", "components", entry.slug) };
}

/**
 * Every component as one list for the explorer gallery. Each entry carries the opening
 * clause of its summary; the sidebar keeps the grouped Foundations tree instead.
 */
export async function listComponentEntries(): Promise<NavEntry[]> {
	let components = await listComponentListings();

	return components.map((entry) => ({
		title: entry.name,
		href: pkgHref.item("ui", "components", entry.slug),
		description: entry.summary ? toHeadline(entry.summary) : undefined,
	}));
}

/** Each `@sdxc/ui` subpath beside the components as one group, in the order they are taught. */
export async function listUiExportGroups(
	subpaths: readonly UiSubpath[] = UI_SUBPATHS,
): Promise<NavGroup[]> {
	return await Promise.all(
		subpaths.map(async (subpath) => ({
			title: UI_SUBPATH_TITLES[subpath],
			entries: (await listUiExports(subpath)).map((entry) => ({
				title: entry.name,
				href: pkgHref.item("ui", subpath, entry.slug),
			})),
		})),
	);
}

export type { NavEntry, NavGroup, NavSection, NavTree } from "~/app/services/navigation-tree";
export { flattenNav, toDocsTree } from "~/app/services/navigation-tree";
