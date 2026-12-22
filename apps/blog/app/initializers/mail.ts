/**
 * The email registry: every email `app/emails/index.ts` declares, mapped onto its template
 * through `lazy()`, so a send imports only the template it renders. Every email is
 * written in English, so the registry has no translator.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createMail, lazy } from "@sdxc/mail";

import emails from "~/app/emails";

/** The registry the job dispatcher's mailer and the support desk render declared emails through. */
export const mail = createMail();

mail.map(
	emails.bookmarks.digest,
	lazy(() => import("~/app/emails/bookmarks/digest")),
);
mail.map(
	emails.encore.support,
	lazy(() => import("~/app/emails/encore/support")),
);
mail.map(
	emails.wakaba.support,
	lazy(() => import("~/app/emails/wakaba/support")),
);
mail.map(
	emails.malfoid.support,
	lazy(() => import("~/app/emails/malfoid/support")),
);
mail.map(
	emails.malfoidPuzzle.support,
	lazy(() => import("~/app/emails/malfoid-puzzle/support")),
);
mail.map(
	emails.press.contact,
	lazy(() => import("~/app/emails/press/contact")),
);
mail.map(
	emails.stories.newComment,
	lazy(() => import("~/app/emails/stories/new-comment")),
);
mail.map(
	emails.stories.reply,
	lazy(() => import("~/app/emails/stories/reply")),
);
