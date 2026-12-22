/**
 * The mailboxes the worker's jobs send from, on the domain verified for the `EMAIL` binding,
 * so a provider accepts the message as the site's own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Address } from "@sdxc/mail";

/** Sender of the bookmarks digest, and of any email that names no sender of its own. */
export const MAIL_FROM: Address = { email: "bookmarks@support.sergiodxa.com", name: "Bookmarks" };

/** Sender of the comment emails, so an inbox tells a reader's comment from the weekly digest. */
export const STORIES_FROM: Address = {
	email: "stories@support.sergiodxa.com",
	name: "Stories by sergiodxa",
};
