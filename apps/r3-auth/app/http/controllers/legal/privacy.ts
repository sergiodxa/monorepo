/**
 * `GET /legal/privacy` — what this server stores about people, who receives it and for how long.
 * Apps and their people find it from the sign-in page and from discovery.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { legalPage } from "~/app/http/responses/legal-page";
import { openTurnstile } from "~/app/initializers/turnstile";
import botCheck from "~/resources/content/legal/bot-check.md?raw";
import pictureCheck from "~/resources/content/legal/picture-check.md?raw";
import source from "~/resources/content/legal/privacy.md?raw";
import routes from "~/routes/web";

/** Where the document says that pictures are checked, which is true only while the check is on. */
const PICTURE_CHECK = "{picture check}";

/** Where the document says that Turnstile checks who types an address, true only while it does. */
const BOT_CHECK = "{bot check}";

/** Shows the document to anyone, signed in or not, with each check in it while that one is on. */
export default createAction(routes.legal.privacy, (ctx) =>
	legalPage(
		ctx,
		source
			.replace(PICTURE_CHECK, ctx.mediaSafety ? pictureCheck : "")
			.replace(BOT_CHECK, openTurnstile() ? botCheck : ""),
	),
);
