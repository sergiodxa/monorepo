/**
 * The buttons beside each window on the Windows page: bring it forward, toggle full
 * screen, or close it. The posted `intent` picks which.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { windows } from "@sdxc/desktop/native";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { numberParam } from "~/app/http/validators/params";
import { flashNotice } from "~/app/services/notice";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** The window calls each intent makes; an unknown intent does nothing. */
const INTENTS = {
	focus: windows.focus,
	fullscreen: windows.toggleFullScreen,
	close: windows.close,
};

/** Runs the posted intent on window `:id` and comes back to the list, saying why when it failed. */
export default createAction(routes.window, async (ctx) => {
	let id = numberParam(ctx.params, "id");
	let form = await ctx.request.formData();
	let intent = form.get("intent");
	let run =
		typeof intent === "string" && Object.hasOwn(INTENTS, intent)
			? INTENTS[intent as keyof typeof INTENTS]
			: undefined;
	if (id !== undefined && run !== undefined) {
		let done = await run(id);
		if (isFailure(done)) {
			flashNotice(ctx.session, {
				kind: "warning",
				title: "macOS refused",
				body: done.error.message,
			});
		}
	}
	return redirectTo(ctx.request, routes.windows.href());
});
