/**
 * The Clear button under the crash reports on the About page: deletes every report the
 * host saved, so the next launch stops sending them, and comes back to About.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { crashes } from "@sdxc/desktop/native";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { flashNotice } from "~/app/services/notice";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** Clears the crash reports and comes back to About, saying whether macOS let it. */
export default createAction(routes.crashes, async (ctx) => {
	let cleared = await crashes.clear();
	flashNotice(
		ctx.session,
		isFailure(cleared)
			? { kind: "warning", title: "The reports stayed", body: cleared.error.message }
			: { kind: "tip", title: "Cleared the crash reports" },
	);
	return redirectTo(ctx.request, routes.about.href());
});
