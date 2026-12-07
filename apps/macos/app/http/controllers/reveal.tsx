/**
 * The Show in Finder and Open in buttons after an export: Finder opens with the exported file
 * selected, or the app macOS picks opens the file. Without an export this session, the Mac
 * beeps instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { flashNotice } from "~/app/services/notice";
import { openExport, revealExport } from "~/app/services/transfer";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** Opens the last export in its app when the posted `intent` is `open`, else shows it in Finder. */
export default createAction(routes.reveal, async (ctx) => {
	let form = await ctx.request.formData();
	if (form.get("intent") === "open") {
		let notice = await openExport(ctx.session, ctx.intl);
		if (notice !== undefined) flashNotice(ctx.session, notice);
	} else {
		await revealExport(ctx.session);
	}
	return redirectTo(ctx.request, routes.home.index.href());
});
