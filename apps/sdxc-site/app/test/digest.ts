/**
 * Fingerprints a response body, so a test can hold a published document to the content it
 * went out with while keeping one short line in place of a copy of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The SHA-256 of `body`, in lowercase hex. */
export async function digest(body: string): Promise<string> {
	let hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body));
	return new Uint8Array(hash).toHex();
}
