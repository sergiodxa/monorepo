/**
 * Which kind of demo a showcase slug names. The demo itself runs on demo.sdxc.dev; this
 * site only needs the slug list so a case study and an old address can name the right kind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import slugs from "~/resources/generated/demo-slugs.json";

/** The shapes a demo comes in, each drawn by its own renderer. */
export type DemoKind = "landing" | "docs" | "app" | "blog" | "personal";

/**
 * The generic names the landing demos had before each took its product's name, so an old
 * address still reaches the same page.
 */
export const LEGACY_LANDING_SLUGS: Readonly<Record<string, string>> = {
	ai: "margin",
	app: "rooftree",
	bakery: "hollyhock",
	book: "the-measure",
	conference: "overprint",
	course: "centered",
	hardware: "strata-two",
	library: "plumb",
	newsletter: "undercurrent",
	saas: "keel",
	studio: "quoin",
};

/** The generated slug lists, one array per kind. */
const DEMO_SLUGS = slugs as Record<DemoKind, string[]>;

/**
 * Every demo slug with its kind, read from the document the showcase extractor writes.
 *
 * @returns One entry per demo: landings, docs sites, apps, blogs, then personal sites.
 */
export function listDemoKinds(): Array<{ slug: string; kind: DemoKind }> {
	return (["landing", "docs", "app", "blog", "personal"] as const).flatMap((kind) =>
		(DEMO_SLUGS[kind] ?? []).map((slug) => ({ slug, kind })),
	);
}

/**
 * The kind of demo a slug names.
 *
 * @param slug The `:slug` a showcase address carries.
 * @returns Its kind, or `null` for a slug with no demo, such as an application in production.
 */
export function findDemoKind(slug: string): DemoKind | null {
	return listDemoKinds().find((entry) => entry.slug === slug)?.kind ?? null;
}
