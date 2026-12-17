/**
 * Decides where a client's logo is: at this server's own address while it hosts the file, or
 * wherever the client said it is. Every page that shows a logo asks here, so a change of logo
 * reaches all of them at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SelectClient } from "~/database/schema";

import routes from "~/routes/web";

/** The columns that decide where a logo is. */
export type LogoOwner = Pick<SelectClient, "id" | "logo_url" | "logo_uploaded_at">;

/**
 * A client's logo for this server's pages, or `null` when it has none and its initial shows
 * instead. A hosted one carries its upload time, so a new logo is seen past any cache.
 */
export function logoSrc(client: LogoOwner): string | null {
	if (client.logo_uploaded_at === null) return client.logo_url;
	return `${routes.clientLogo.href({ clientId: client.id })}?v=${client.logo_uploaded_at}`;
}
