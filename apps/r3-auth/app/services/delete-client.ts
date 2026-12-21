/**
 * Deletes a client with everything kept for it: the access people gave it, its registration
 * and the logo hosted for it. The logo goes last, so a page still showing the client never
 * points at a missing file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AuthModels } from "~/app/models";
import type { SelectClient } from "~/database/schema";

import { deleteLogo } from "~/app/models/logos";
import { forgetLogo } from "~/app/services/image-cache";

/**
 * Deletes a client; one that is already gone is left as it is.
 *
 * @returns What it was, or `null` when it was already gone.
 */
export async function deleteClient(
	models: AuthModels,
	clientId: string,
): Promise<SelectClient | null> {
	let client = await models.clients.find(clientId);
	await models.grants.deleteByClientId(clientId);
	await models.clients.delete(clientId);
	await deleteLogo(clientId);
	await forgetLogo(clientId);
	return client;
}
