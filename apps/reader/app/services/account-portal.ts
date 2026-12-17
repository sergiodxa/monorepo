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

/**
 * The address to link to, naming this app so the provider offers a way back to it.
 *
 * @param returnTo - The absolute URL of the page the link leads back to
 * @example accountPortalUrl(new URL("/settings", ctx.url));
 */
export function accountPortalUrl(returnTo: URL): string {
	let url = new URL("/portal", authOrigin());
	url.searchParams.set("client_id", env.CLIENT_ID);
	url.searchParams.set("page", "profile");
	url.searchParams.set("return_to", returnTo.href);
	return url.href;
}
