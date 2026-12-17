/**
 * `GET /legal/privacy` — what this server stores about people, who receives it and for how long.
 * Apps and their people find it from the sign-in page and from discovery.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { legalPage } from "~/app/http/responses/legal-page";
import source from "~/resources/content/legal/privacy.md?raw";
import routes from "~/routes/web";

/** Shows the document to anyone, signed in or not. */
export default createAction(routes.legal.privacy, (ctx) => legalPage(ctx, source));
