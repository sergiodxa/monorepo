/**
 * The sidebars the documentation reads in: the guides under `/docs`, the package
 * reference under `/api`, and one each for the two catalogues.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CatalogueEntry, ComponentModule } from "~/app/services/components";
import type { NavEntry, NavGroup, NavSection, NavTree } from "~/app/services/navigation-tree";

import { listComponentListings, listComponents } from "~/app/services/components";
import { listGuides } from "~/app/services/docs";
import { toHeadline } from "~/app/services/headline";
import { listPackageGroups } from "~/app/services/packages";
import { listUiExports } from "~/app/services/ui-exports";
import { UI_SUBPATH_TITLES, UI_SUBPATHS } from "~/app/services/ui-subpaths";
import { listUtilityFamilies } from "~/app/services/utilities";
import { foundationsFor } from "~/resources/content/foundations";
import routes from "~/routes/web";

/** The section the changelog is read under, which the guides beside it already declare. */
const RELEASES_SECTION = "Releases";

/**
 * The packages whose reference is a catalogue of hundreds of pages. Each draws its own
 * sidebar under `/api/<name>`, so the package sidebar leaves them out.
 */
export const CATALOGUE_PACKAGES = new Set(["u", "ui"]);

/**
 * The guides, under the sections their frontmatter files them in. Every builder here
 * reads per call, because work in the worker's global scope fails upload validation.
 */
export async function buildGuidesNav(): Promise<NavTree> {
	let sections = await listGuides();

	return {
		label: "Documentation",
		href: routes.docs.index.href(),
		sections: sections.map((section) => {
			let entries = section.guides.map((guide) => ({
				title: guide.frontmatter.title,
				href: routes.docs.show.href({ slug: guide.slug }),
			}));

			if (section.title === RELEASES_SECTION) {
				entries.push({ title: "Changelog", href: routes.docs.changelog.href() });
			}

			return { title: section.title, entries, groups: [] };
		}),
	};
}

/** Every package but the two catalogues, under the group the taxonomy files it in. */
export async function buildPackagesNav(): Promise<NavTree> {
	let groups = listPackageGroups().map((group) => ({
		title: group.title,
		entries: group.packages
			.filter((entry) => !CATALOGUE_PACKAGES.has(entry.directory))
			.map((entry) => ({
				title: entry.name,
				href: routes.api.show.href({ name: entry.directory }),
			})),
		groups: [],
	}));

	return {
		label: "API",
		href: routes.api.index.href(),
		sections: [
			{
				title: "Packages",
				entries: [{ title: "Every package", href: routes.api.index.href() }],
				groups: [],
			},
			...groups.filter((group) => group.entries.length > 0),
		],
	};
}

/** The `@sdxc/u` catalogue, each utility under the subpath it is imported from. */
export async function buildUtilitiesNav(): Promise<NavTree> {
	return {
		label: "@sdxc/u",
		href: routes.api.show.href({ name: "u" }),
		sections: [
			{
				title: "@sdxc/u",
				entries: [{ title: "Overview", href: routes.api.show.href({ name: "u" }) }],
				groups: [],
			},
			{ title: "Utilities", entries: [], groups: await listUtilityGroups() },
		],
	};
}

/**
 * The `@sdxc/ui` catalogue: the theme contract ahead of the components that read it,
 * then each subpath the components are built from, under the name it is imported by.
 */
export async function buildComponentsNav(): Promise<NavTree> {
	return {
		label: "@sdxc/ui",
		href: routes.api.show.href({ name: "ui" }),
		sections: [
			{
				title: "@sdxc/ui",
				entries: [
					{ title: "Overview", href: routes.api.show.href({ name: "ui" }) },
					{ title: "Theming", href: routes.api.component.href({ component: "theming" }) },
				],
				groups: [],
			},
			...(await listComponentGroups()),
			...(await listUiExportGroups()).map((group) => ({ ...group, groups: [] })),
		],
	};
}

/**
 * The sidebar a package's page draws: a catalogue's own, or the package sidebar for
 * every other package, including a name that matches none.
 */
export async function buildPackageNav(name: string): Promise<NavTree> {
	if (name === "u") return await buildUtilitiesNav();
	if (name === "ui") return await buildComponentsNav();
	return await buildPackagesNav();
}

/** Each utility family as one collapsible group, named after the subpath it is imported from. */
export async function listUtilityGroups(): Promise<NavGroup[]> {
	let families = await listUtilityFamilies();

	return families.map((family) => ({
		title: family.name,
		entries: family.utilities.map((utility) => ({
			title: utility.name,
			href: routes.api.utility.href({ utility: utility.name }),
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
 * assembling a landing, a docs site or a dashboard finds that kit in one list. Each opens
 * on its Foundations page, the intro a reader meets before any one component.
 */
export async function listComponentGroups(): Promise<NavSection[]> {
	let components = await listComponents();
	return COMPONENT_GROUPS.map(({ module, title }) => {
		let foundations = foundationsFor(module);
		return {
			title,
			entries: [
				{
					title: "Foundations",
					href: routes.api.component.href({ component: foundations.slug }),
				},
				...components.filter((entry) => entry.module === module).map(componentNavEntry),
			],
			groups: [],
		};
	});
}

/** The title the tree gives a folder of components, which its pages are filed under. */
export function componentGroupTitle(module: ComponentModule): string {
	return COMPONENT_GROUPS.find((group) => group.module === module)?.title ?? "Components";
}

/** A component's link in the tree, titled with the name it is imported by. */
function componentNavEntry(entry: CatalogueEntry): NavEntry {
	return { title: entry.name, href: routes.api.component.href({ component: entry.slug }) };
}

/**
 * Every component as one list for the explorer gallery. Each entry carries the opening
 * clause of its summary; the sidebar keeps the grouped Foundations tree instead.
 */
export async function listComponentEntries(): Promise<NavEntry[]> {
	let components = await listComponentListings();

	return components.map((entry) => ({
		title: entry.name,
		href: routes.api.component.href({ component: entry.slug }),
		description: entry.summary ? toHeadline(entry.summary) : undefined,
	}));
}

/** Each `@sdxc/ui` subpath beside the components as one group, in the order they are taught. */
export async function listUiExportGroups(): Promise<NavGroup[]> {
	return await Promise.all(
		UI_SUBPATHS.map(async (subpath) => ({
			title: UI_SUBPATH_TITLES[subpath],
			entries: (await listUiExports(subpath)).map((entry) => ({
				title: entry.name,
				href: routes.api.uiExport.href({ subpath, slug: entry.slug }),
			})),
		})),
	);
}

export type { NavEntry, NavGroup, NavSection, NavTree } from "~/app/services/navigation-tree";
export { flattenNav, toDocsTree } from "~/app/services/navigation-tree";
