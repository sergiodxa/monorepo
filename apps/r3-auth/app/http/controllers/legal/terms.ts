/**
 * `GET /legal/terms` — the rules for using an account.
 * Apps and their people find it from the sign-in page and from discovery.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { legalPage } from "~/app/http/responses/legal-page";
import source from "~/resources/content/legal/terms.md?raw";
import routes from "~/routes/web";

/** Shows the document to anyone, signed in or not. */
export default createAction(routes.legal.terms, (ctx) => legalPage(ctx, source));
