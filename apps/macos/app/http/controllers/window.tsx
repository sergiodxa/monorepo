/**
 * The buttons beside each window on the Windows page: bring it forward, center, minimize,
 * keep on top, full screen, gather every window into its tabs, print, save as PDF or close.
 * The posted `intent` picks which.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NativeError } from "@sdxc/desktop/native";
import type { Result } from "@sdxc/result";

import { windows } from "@sdxc/desktop/native";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import type { Notice } from "~/app/services/notice";

import { numberParam } from "~/app/http/validators/params";
import { flashNotice } from "~/app/services/notice";
import { savePDF } from "~/app/services/transfer";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** What each intent does to window `id`, answering what to tell the user, if anything. */
const INTENTS: Record<string, (id: number) => Promise<Notice | undefined>> = {
	focus: (id) => refusal(windows.focus(id)),
	center: (id) => refusal(windows.center(id)),
	minimize: (id) => refusal(windows.minimize(id)),
	"on-top": (id) => refusal(windows.setAlwaysOnTop(id, true)),
	"not-on-top": (id) => refusal(windows.setAlwaysOnTop(id, false)),
	fullscreen: (id) => refusal(windows.toggleFullScreen(id)),
	merge: (id) => refusal(windows.mergeAll(id)),
	print: (id) => refusal(windows.print(id)),
	pdf: (id) => savePDF(id),
	close: (id) => refusal(windows.close(id)),
};

/** A notice saying why macOS refused `call`, or `undefined` once it succeeded. */
async function refusal(call: Promise<Result<unknown, NativeError>>): Promise<Notice | undefined> {
	let done = await call;
	return isFailure(done)
		? { kind: "warning", title: "macOS refused", body: done.error.message }
		: undefined;
}

/** Runs the posted intent on window `:id` and comes back to the list, saying why when it failed. */
export default createAction(routes.window, async (ctx) => {
	let id = numberParam(ctx.params, "id");
	let form = await ctx.request.formData();
	let intent = form.get("intent");
	let run =
		typeof intent === "string" && Object.hasOwn(INTENTS, intent) ? INTENTS[intent] : undefined;
	let notice = id === undefined || run === undefined ? undefined : await run(id);
	if (notice !== undefined) flashNotice(ctx.session, notice);
	return redirectTo(ctx.request, routes.windows.href());
});
