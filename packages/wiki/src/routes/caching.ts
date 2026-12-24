/**
 * How long each answer of a wiki may be reused, and the validator that lets an unchanged one answer 304.
 * Everything here is the same for every reader, so shared caches keep it too, except what a search found.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PolicyOptions } from "@sdxc/http/cache";

import { etag, policy } from "@sdxc/http/cache";
import { isSuccess } from "@sdxc/result";

/** What an address answered, which decides how long it is kept. */
export type Answer = "page" | "search" | "missing" | "redirect" | "random" | "failure";

/**
 * The policies of a wiki that names its build. A page's age is how long a deploy may take to reach
 * readers. A missing page or a redirect is kept briefly, so a page written later appears soon. Readers may
 * search for anything, so only their own browsers keep the answers and shared caches never fill with them.
 */
const POLICIES: Record<Answer, PolicyOptions> = {
	page: { visibility: "public", maxAge: "5 minutes" },
	search: { visibility: "private", maxAge: "5 minutes" },
	missing: { visibility: "public", maxAge: "1 minute" },
	redirect: { visibility: "public", maxAge: "1 minute" },
	random: { noStore: true },
	failure: { noStore: true },
};

/** The answers a build's name gives a validator, since the build and the address say all they hold. */
const VALIDATED = new Set<Answer>(["page", "search"]);

/** Without the name of a build, no copy can be told from an outdated one. */
function unversioned({ visibility, noStore }: PolicyOptions): PolicyOptions {
	return noStore ? { noStore } : { visibility, noCache: true };
}

/**
 * The validator names the build and the address, never the HTML: an app may write values made for each
 * request into its document, which would give an unchanged page a different one every time.
 *
 * @param answer - What the address answered
 * @param address - The request's path, then the values of the query that change the answer
 * @param version - The build the pages come from; none, or an empty one, stops answers from being reused
 * @returns The answer's `Cache-Control`, with an `ETag` for a page or a list of a named build
 */
export async function cacheHeaders(
	answer: Answer,
	address: (string | null)[],
	version: string | undefined,
): Promise<Headers> {
	let options = version ? POLICIES[answer] : unversioned(POLICIES[answer]);
	let headers = new Headers({ "Cache-Control": policy(options).toString() });
	if (!version || !VALIDATED.has(answer)) return headers;

	let tag = await etag(JSON.stringify([version, ...address]), { weak: true });
	if (isSuccess(tag)) headers.set("ETag", tag.data);
	return headers;
}
