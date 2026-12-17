/**
 * The link to a person's own account at the identity provider, where their name, picture, email
 * and ways to sign in are changed for every app they use. The link carries no secret: the
 * provider signs the person in on the way when it has to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { AUTH_ORIGIN } from "~/app/initializers/issuer";

/**
 * The address to link to, naming this app so the provider offers a way back to it.
 *
 * @param clientId - This app's client id at the provider.
 * @param returnTo - The absolute URL of the page the link is on.
 * @example accountPortalUrl(getEnv("CLIENT_ID"), new URL("/cms", ctx.url));
 */
export function accountPortalUrl(clientId: string, returnTo: URL): string {
	let url = new URL("/portal", AUTH_ORIGIN);
	url.searchParams.set("client_id", clientId);
	url.searchParams.set("page", "profile");
	url.searchParams.set("return_to", returnTo.href);
	return url.href;
}
