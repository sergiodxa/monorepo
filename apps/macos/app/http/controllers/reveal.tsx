/**
 * The Show in Finder button after an export: Finder opens with the exported file
 * selected. Without an export this session, the Mac beeps instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { revealExport } from "~/app/services/transfer";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** Shows the last export in Finder and comes back home. */
export default createAction(routes.reveal, async (ctx) => {
	await revealExport(ctx.session);
	return redirectTo(ctx.request, routes.home.index.href());
});
