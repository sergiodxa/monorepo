/**
 * The way back from a person's account to the app that sent them. Only an address on a host the
 * app signs people in at is offered, so a link from anyone else cannot lead a person away from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { toMs } from "@sdxc/duration";

import type { PortalState } from "~/app/http/middleware/session";
import type { AuthModels } from "~/app/models";

import { redirectUrisOf } from "~/app/models/clients";

/** How long the way back is offered, so a later visit of their own does not show an old app. */
const PORTAL_TTL_MS = toMs("1 hour");

/** The app and address to come back to, or `null` when the pair is not one to trust. */
export async function openPortal(
	models: AuthModels,
	clientId: string | undefined,
	returnTo: string | undefined,
): Promise<PortalState | null> {
	let url = returnTo ? URL.parse(returnTo) : null;
	if (!clientId || !url || (url.protocol !== "https:" && url.protocol !== "http:")) return null;

	let client = await models.clients.find(clientId);
	let known = client && redirectUrisOf(client).some((uri) => URL.parse(uri)?.origin === url.origin);
	return client && known
		? { appName: client.name, returnTo: url.href, openedAt: Date.now() }
		: null;
}

/** The way back while it is still offered, or `null`. */
export function currentPortal(state: PortalState | null, now: number): PortalState | null {
	return state && now - state.openedAt < PORTAL_TTL_MS ? state : null;
}
