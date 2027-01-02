/**
 * The site's own identity: the one origin every canonical URL is built from, its author, and
 * how it describes itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Where this site is read, which is the origin every URL it publishes is built on. */
export const SITE_URL = "https://sdxc.dev";

/** Where every demo runs, so a case study can link a reader straight at the demo host. */
export const DEMOS_ORIGIN = "https://demo.sdxc.dev";

/**
 * The address a demo answers on.
 *
 * @param slug The demo's slug.
 * @param page A path under the demo, without a leading slash.
 */
export function demoHref(slug: string, page?: string): string {
	if (page === undefined || page === "") return `${DEMOS_ORIGIN}/${slug}`;
	return `${DEMOS_ORIGIN}/${slug}/${page}`;
}

/**
 * Hosts the site answered on before {@link SITE_URL}. The worker still serves them so old
 * links resolve, and redirects a page read there to the same path on the current origin.
 */
export const FORMER_HOSTS = ["sdxc.sergiodxa.com"];

/** Who wrote the collection, credited wherever the site names a person. */
export const AUTHOR_NAME = "Sergio Xalambrí";

/** The author's own site, which is where the writing about this work lives. */
export const AUTHOR_URL = "https://sergiodxa.com";

/** The author's handle on X, where new packages and releases are announced. */
export const AUTHOR_X_HANDLE = "@sergiodxa";

/** The profile `AUTHOR_X_HANDLE` names. */
export const AUTHOR_X_URL = "https://x.com/sergiodxa";

/** The author's GitHub profile, the account the repository and the packages are published from. */
export const AUTHOR_GITHUB_URL = "https://github.com/sergiodxa";

/** The avatar GitHub serves for {@link AUTHOR_GITHUB_URL}. */
export const AUTHOR_PHOTO_URL = "https://github.com/sergiodxa.png";

/**
 * Profiles that name the same person. Pages link them with `rel="me"` so a reader can
 * check the site belongs to that person.
 */
export const AUTHOR_PROFILES = [AUTHOR_URL, AUTHOR_X_URL, AUTHOR_GITHUB_URL] as const;

/** Where the collection is read and its issues are filed. */
export const REPOSITORY_URL = "https://github.com/sergiodxa/monorepo";

/** Where every package is published. */
export const NPM_ORG_URL = "https://www.npmjs.com/org/sdxc";

/** Where a reader funds the author's work on these packages. */
export const SPONSOR_URL = "https://github.com/sponsors/sergiodxa";

/** Where a reader joins the Discord community around these packages. */
export const DISCORD_URL = "https://discord.gg/P4j4kzpfE4";

/** What the collection is, for a page that states nothing of its own. */
export const SITE_DESCRIPTION =
	"Small TypeScript packages built on web standards. Take one, or take the set.";

/** The name a social card and a structured-data node call this site. */
export const SITE_NAME = "sdxc";

/** The absolute form of a path on this site, for a document that must name one. */
export function absoluteUrl(path: string): string {
	return new URL(path, SITE_URL).href;
}

/** The mailbox the site's email is sent from; `sdxc.dev` must stay a verified sending domain. */
export const MAIL_FROM = { email: "no-reply@sdxc.dev", name: "sdxc" };

/** Where a docs reader's question lands, and the address the form offers when sending fails. */
export const CONTACT_INBOX = "hello+sdxc@sergiodxa.com";
