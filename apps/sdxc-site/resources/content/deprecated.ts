/**
 * The published packages the site steers readers away from, each with what to use in its
 * place. A package named here leaves every list, count and search of the site, and its own
 * pages stay up for the readers who still have it installed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** What a deprecated package's page recommends instead of installing it. */
export interface PackageDeprecation {
	/** Why the package is no longer needed, in one sentence. */
	reason: string;
	/** What to write instead, as it appears in code. */
	replacement: string;
	/** The heading of the package's own README that explains how to move. */
	migration: { title: string; id: string };
}

/** Every deprecated package, by its workspace directory. */
export const DEPRECATED_PACKAGES: Readonly<Record<string, PackageDeprecation>> = {
	"lazy-frame": {
		reason: "Remix loads frames lazily by itself since @remix-run/component 1.5.0.",
		replacement: '<Frame loading="lazy">',
		migration: { title: "Move to Remix's lazy frames", id: "move-to-remix-s-lazy-frames" },
	},
};
