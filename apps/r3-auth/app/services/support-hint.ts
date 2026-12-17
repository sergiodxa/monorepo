/**
 * The `login_hint` that opens an app as someone else. An app sends back the hint it was opened
 * with, so the request it names travels through the app and is checked again when it returns.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ISSUER_HOST } from "~/config/oidc";

/** What sets a support request apart from a hint naming a person, as any other one does. */
const PREFIX = "support:";

/** The support request a hint names, or `undefined` for any other hint. */
export function supportRequestIn(hint: string | undefined): string | undefined {
	return hint?.startsWith(PREFIX) ? hint.slice(PREFIX.length) : undefined;
}

/** Where an app starts the visit of one request, the third-party login OpenID Connect defines. */
export function supportStartUrl(supportUri: string, requestId: string): string {
	let url = new URL(supportUri);
	url.searchParams.set("iss", new URL(ISSUER_HOST).origin);
	url.searchParams.set("login_hint", `${PREFIX}${requestId}`);
	return url.toString();
}
