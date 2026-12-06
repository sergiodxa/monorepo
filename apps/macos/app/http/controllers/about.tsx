/**
 * The about page, with the app details macOS reports and the notice the last control
 * posted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { takeNotice } from "~/app/services/notice";
import { systemStatus } from "~/app/services/system";
import AboutView from "~/resources/views/about";
import routes from "~/routes/web";

import { page } from "./page";

/** GET /about. */
export default createAction(routes.about, async (ctx) =>
	page(
		"About",
		<AboutView status={await systemStatus(ctx.session)} notice={takeNotice(ctx.session)} />,
	),
);
