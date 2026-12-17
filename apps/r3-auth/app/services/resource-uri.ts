/**
 * The address an app answers AI tools at, written one way only, so the one an administrator typed,
 * the one a tool asks for and the one in a token compare as equal strings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Hosts an app under development runs at, the only ones reached without https. */
const LOCAL_HOSTS: readonly string[] = ["localhost", "127.0.0.1", "[::1]"];

/**
 * The address without a trailing slash, or `null` for one that cannot be a resource: it has to be
 * absolute, without a fragment (RFC 8707 §2) and over https.
 */
export function normalizeResource(value: string): string | null {
	let url = URL.parse(value);
	if (!url || value.includes("#") || url.username || url.password) return null;

	let local = url.protocol === "http:" && LOCAL_HOSTS.includes(url.hostname);
	if (url.protocol !== "https:" && !local) return null;

	return url.search ? url.href : url.href.replace(/\/+$/, "");
}
