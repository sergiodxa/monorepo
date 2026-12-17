/**
 * The query string an app sends a person here with. Everything is optional, so a link with a
 * mistake still opens the person's account.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

/** The pages an app can open, by the name it gives in `page`. */
export const PORTAL_PAGES = [
	"profile",
	"edit-profile",
	"email",
	"sessions",
	"apps",
	"password",
	"passkeys",
	"connections",
	"two-step",
	"billing",
	"delete",
] as const;

/** A page an app can open. */
export type PortalPage = (typeof PORTAL_PAGES)[number];

/** The query as it arrives; what each value may be is the controller's to decide. */
export const PortalQuerySchema = s.object({
	client_id: s.optional(s.string()),
	return_to: s.optional(s.string()),
	page: s.optional(s.string()),
});
