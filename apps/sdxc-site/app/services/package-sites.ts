/**
 * The `PackageSite` registry: which kinds of content each package's site under `/pkg/<name>`
 * has, what each kind is called, and the one place every `/pkg` address is built, so a page,
 * the sidebar, search and the machine surfaces all name a package page the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackageEntry } from "~/app/services/packages";

import { findPackage } from "~/app/services/packages";
import { UI_SUBPATHS } from "~/app/services/ui-subpaths";
import routes from "~/routes/web";

/**
 * A kind of content a package site lists. The segment names what its entries are, so
 * `guides/<slug>` and `components/<slug>` never collide; `gallery` is the one naming a page,
 * since an icon opens in a dialog over it rather than on a page of its own.
 */
export type PackageKind =
	| "guides"
	| "utilities"
	| "components"
	| "mixins"
	| "behaviors"
	| "animations"
	| "styles"
	| "gallery";

/** How a kind is titled in a sidebar, a list page's heading and a breadcrumb. */
export const KIND_TITLES: Readonly<Record<PackageKind, string>> = {
	guides: "Guides",
	utilities: "Utilities",
	components: "Components",
	mixins: "Mixins",
	behaviors: "Behaviors",
	animations: "Animations",
	styles: "Styles",
	gallery: "Gallery",
};

/** The catalogue kinds a package has beyond `guides`, which every package has. */
const CATALOGUE_KINDS: Readonly<Record<string, readonly PackageKind[]>> = {
	u: ["utilities"],
	ui: ["components", ...UI_SUBPATHS],
	icons: ["gallery"],
};

/** One package's site: the package, and the kinds of content its site lists, in sidebar order. */
export interface PackageSite {
	/** The workspace directory, which is the `/pkg/<name>` segment. */
	name: string;
	entry: PackageEntry;
	kinds: readonly PackageKind[];
}

/**
 * The site of a published package, or `null` for a name no package answers to, which every
 * `/pkg/<name>` page answers with its not-found page.
 */
export function findPackageSite(name: string): PackageSite | null {
	let entry = findPackage(name);
	if (entry === null) return null;
	return { name, entry, kinds: ["guides", ...(CATALOGUE_KINDS[name] ?? [])] };
}

/** Whether a package's site lists a kind, read from a URL segment that may name anything. */
export function siteKind(site: PackageSite, kind: string): PackageKind | null {
	return site.kinds.find((candidate) => candidate === kind) ?? null;
}

/** The catalogue kinds of a site, which is every kind but `guides`. */
export function catalogueKinds(site: PackageSite): PackageKind[] {
	return site.kinds.filter((kind) => kind !== "guides");
}

/**
 * Every `/pkg` address, built through the route table. A slug may hold `/`, as a guide in a
 * folder does (`macos/ai`), and keeps it in the URL.
 */
export const pkgHref = {
	index: () => routes.pkg.index.href(),
	site: (name: string) => routes.pkg.show.href({ name }),
	api: (name: string) => routes.pkg.api.href({ name }),
	list: (name: string, kind: PackageKind) => routes.pkg.list.href({ name, kind }),
	item: (name: string, kind: PackageKind, slug: string) =>
		routes.pkg.item.href({ name, kind, slug }),
};

/** The `.md` twin of every address {@link pkgHref} builds. */
export const pkgMarkdownHref = {
	index: () => routes.pkg.index.href({ format: "md" }),
	site: (name: string) => routes.pkg.show.href({ name, format: "md" }),
	api: (name: string) => routes.pkg.api.href({ name, format: "md" }),
	list: (name: string, kind: PackageKind) => routes.pkg.list.href({ name, kind, format: "md" }),
	item: (name: string, kind: PackageKind, slug: string) =>
		routes.pkg.item.href({ name, kind, slug, format: "md" }),
};
