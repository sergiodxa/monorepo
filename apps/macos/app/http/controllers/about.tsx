/**
 * The about page, with the app details, permissions, voices, reminders and crash reports
 * macOS reports, the live note count, and the notice the last control posted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { capabilities } from "~/app/services/capabilities";
import { takeNotice } from "~/app/services/notice";
import { systemStatus } from "~/app/services/system";
import AboutView from "~/resources/views/about";
import routes from "~/routes/web";

import { page } from "./page";

/** GET /about. */
export default createAction(routes.about, async (ctx) => {
	let [status, found, notes] = await Promise.all([
		systemStatus(ctx.session),
		capabilities(),
		ctx.notes.list(),
	]);
	return page(
		ctx.intl,
		ctx.intl.t("titles.about"),
		<AboutView
			status={status}
			capabilities={found}
			notes={{ count: notes.length, revision: ctx.notes.revision() }}
			notice={takeNotice(ctx.session)}
		/>,
	);
});
