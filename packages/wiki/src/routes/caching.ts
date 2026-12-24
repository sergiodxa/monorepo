/**
 * How long each answer of a wiki may be reused, and the validator that lets an unchanged page answer 304.
 * Everything here is the same for every reader, so shared caches keep it too.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PolicyOptions } from "@sdxc/http/cache";

import { etag, policy } from "@sdxc/http/cache";
import { isSuccess } from "@sdxc/result";

/** What an address answered, which decides how long it is kept. */
export type Answer = "page" | "missing" | "redirect" | "failure";

/**
 * The policies of a wiki that names its build. A page's age is how long a deploy may take to reach
 * readers. A missing page or a redirect is kept briefly, so a page written later appears soon.
 */
const POLICIES: Record<Answer, PolicyOptions> = {
	page: { visibility: "public", maxAge: "5 minutes" },
	missing: { visibility: "public", maxAge: "1 minute" },
	redirect: { visibility: "public", maxAge: "1 minute" },
	failure: { noStore: true },
};

/** Without the name of a build, no copy can be told from an outdated one. */
const UNVERSIONED: PolicyOptions = { visibility: "public", noCache: true };

/**
 * The validator names the build and the address, never the HTML: an app may write values made for each
 * request into its document, which would give an unchanged page a different one every time.
 *
 * @param answer - What the address answered
 * @param pathname - The request's path
 * @param version - The build the pages come from; none, or an empty one, stops answers from being reused
 * @returns The answer's `Cache-Control`, with an `ETag` for a page of a named build
 */
export async function cacheHeaders(
	answer: Answer,
	pathname: string,
	version: string | undefined,
): Promise<Headers> {
	let reusable = Boolean(version) || answer === "failure";
	let headers = new Headers({
		"Cache-Control": policy(reusable ? POLICIES[answer] : UNVERSIONED).toString(),
	});
	if (!version || answer !== "page") return headers;

	let tag = await etag(JSON.stringify([version, pathname]), { weak: true });
	if (isSuccess(tag)) headers.set("ETag", tag.data);
	return headers;
}
