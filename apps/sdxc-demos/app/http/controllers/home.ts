/**
 * `GET /` on the demo host. The showcase of case studies lives on sdxc.dev, so the bare
 * host sends the reader there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRedirectResponse } from "remix/response/redirect";
import { createAction } from "remix/router";

import { SHOWCASE_URL } from "~/config/constants";
import routes from "~/routes/web";

/** Redirects the demo host's root to the documentation site's demo showcase. */
export default createAction(routes.home, () =>
	createRedirectResponse(`${SHOWCASE_URL}?kind=demo`, 302),
);
