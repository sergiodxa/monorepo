/**
 * Stories of the page that a reply email's link opens: stopping the emails, turning them back on,
 * and a link that names nobody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { ReplyEmailsView } from "~/resources/views/stories/reply-emails";

/** Where the button posts. */
const ACTION = "/stories/reply-emails";

export default {
	on: () => renderPage(ReplyEmailsView, { action: ACTION, on: true }),
	off: () => renderPage(ReplyEmailsView, { action: ACTION, on: false }),
	brokenLink: () => renderPage(ReplyEmailsView, { action: ACTION, on: null }),
} satisfies Stories;
