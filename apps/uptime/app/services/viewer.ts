/**
 * Who is signed in, for anything that draws or decides by person. It only reads what the auth
 * middleware left on the request, so a layout can ask without loading what signs people in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { getContext } from "remix/middleware/async-context";
import { Auth } from "remix/middleware/auth";

import type { VisitSession } from "~/app/services/support/visit";

/**
 * The authenticated viewer, as the app names the claims it shows a person back to
 * themselves with. Every field but `id` is display data, so an absent claim reads as
 * empty text and a view can print it straight.
 */
export interface Viewer {
	/** OIDC subject id, which every record this app owns is keyed on. */
	id: string;
	name: string;
	email: string;
	avatar: string;
	/**
	 * Set while a member of the support staff uses the app as this person. Every other field is
	 * still the person's, so anything that names who is acting reads this first.
	 */
	visit?: VisitSession;
}

/** The current authenticated viewer, or `null` for a request nobody is signed in on. */
export function getViewer(): Viewer | null {
	let state = getContext().get(Auth) as { ok: boolean; identity: Viewer };
	if (!state.ok) return null;
	return state.identity;
}
