/**
 * The controls on the About page: appearance, launch at login, updates, the data folder,
 * the Remix website and relaunch. The posted `intent` picks which, and `value` carries
 * the choice for the ones that take one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { flashNotice } from "~/app/services/notice";
import { runSystemIntent } from "~/app/services/system";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** Runs the posted control and comes back to About, saying what changed. */
export default createAction(routes.system, async (ctx) => {
	let form = await ctx.request.formData();
	let intent = form.get("intent");
	let value = form.get("value");
	let notice = await runSystemIntent(
		typeof intent === "string" ? intent : "",
		typeof value === "string" ? value : "",
		ctx.session,
		ctx.intl,
	);
	if (notice !== undefined) flashNotice(ctx.session, notice);
	return redirectTo(ctx.request, routes.about.href());
});
