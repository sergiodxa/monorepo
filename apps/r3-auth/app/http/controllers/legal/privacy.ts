/**
 * `GET /legal/privacy` — what this server stores about people, who receives it and for how long.
 * Apps and their people find it from the sign-in page and from discovery.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { legalPage } from "~/app/http/responses/legal-page";
import pictureCheck from "~/resources/content/legal/picture-check.md?raw";
import source from "~/resources/content/legal/privacy.md?raw";
import routes from "~/routes/web";

/** Where the document says that pictures are checked, which is true only while the check is on. */
const PICTURE_CHECK = "{picture check}";

/** Shows the document to anyone, signed in or not, with the picture check in it while it is on. */
export default createAction(routes.legal.privacy, (ctx) =>
	legalPage(ctx, source.replace(PICTURE_CHECK, ctx.mediaSafety ? pictureCheck : "")),
);
