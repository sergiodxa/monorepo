/**
 * The demo host's own identity: the origin every canonical URL is built from, and the
 * documentation site a demo links back to for its case study.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Where these demos are read. */
export const SITE_URL = "https://demo.sdxc.dev";

/** Hosts the demo Worker answered on before {@link SITE_URL}. */
export const FORMER_HOSTS: string[] = [];

/** Who wrote the collection, credited wherever a demo names a person. */
export const AUTHOR_NAME = "Sergio Xalambrí";

/** The author's own site. */
export const AUTHOR_URL = "https://sergiodxa.com";

/** The author's handle on X. */
export const AUTHOR_X_HANDLE = "@sergiodxa";

/** The profile `AUTHOR_X_HANDLE` names. */
export const AUTHOR_X_URL = "https://x.com/sergiodxa";

/** The author's GitHub profile. */
export const AUTHOR_GITHUB_URL = "https://github.com/sergiodxa";

/** The avatar GitHub serves for {@link AUTHOR_GITHUB_URL}. */
export const AUTHOR_PHOTO_URL = "https://github.com/sergiodxa.png";

/** Profiles that name the same person. */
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

/** The name a social card and a structured-data node call this host. */
export const SITE_NAME = "sdxc demos";

/** The documentation site a demo's chrome links back to. */
export const DOCS_ORIGIN = "https://sdxc.dev";

/** The showcase of case studies, which stays on the documentation site. */
export const SHOWCASE_URL = `${DOCS_ORIGIN}/showcase`;

/**
 * An address on the documentation site.
 *
 * @param path A path that starts with `/`.
 */
export function docsUrl(path: string): string {
	return `${DOCS_ORIGIN}${path}`;
}

/** The absolute form of a path on this host. */
export function absoluteUrl(path: string): string {
	return new URL(path, SITE_URL).href;
}

/** The mailbox a demo would send from, unused while demos send no mail. */
export const MAIL_FROM = { email: "no-reply@sdxc.dev", name: "sdxc" };

/** Where a docs reader's question lands on the documentation site. */
export const CONTACT_INBOX = "hello+sdxc@sergiodxa.com";
