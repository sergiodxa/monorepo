/**
 * The answer to WebKit's own favicon request. An empty 204 keeps the not-found page
 * out of the icon slot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import routes from "~/routes/web";

/** GET /favicon.ico. */
export default createAction(routes.favicon, () => new Response(null, { status: 204 }));
