/**
 * The link to a person's own account at the identity provider, where their name, picture, email
 * and password are changed for every app they sign in to. The link carries no secret: the
 * provider signs the person in on the way when it has to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { env } from "cloudflare:workers";

import { authOrigin } from "~/app/initializers/issuer";

/** The account pages the provider opens by name. */
export type AccountPortalPage =
	| "profile"
	| "edit-profile"
	| "email"
	| "sessions"
	| "apps"
	| "password"
	| "passkeys"
	| "connections"
	| "two-step"
	| "billing"
	| "delete";

/**
 * The address to link to, naming this app so the provider offers a way back to it.
 *
 * @param returnTo - The absolute URL of the page the link is on; the way back shows only when
 *   its origin is one this app is registered under
 * @param page - What to open there
 * @example accountPortalUrl(new URL("/app/acme/account", ctx.url), "password");
 */
export function accountPortalUrl(returnTo: URL, page: AccountPortalPage = "profile"): string {
	let url = new URL("/portal", authOrigin());
	url.searchParams.set("client_id", env.CLIENT_ID);
	url.searchParams.set("page", page);
	url.searchParams.set("return_to", returnTo.href);
	return url.href;
}
