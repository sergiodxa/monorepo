/**
 * The buttons beside each window on the Windows page: bring it forward, center, minimize,
 * keep on top, full screen, gather every window into its tabs, print, save as PDF or close.
 * The posted `intent` picks which.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NativeError } from "@sdxc/desktop/macos";
import type { I18n } from "@sdxc/i18n";
import type { Result } from "@sdxc/result";

import * as windows from "@sdxc/desktop/macos/windows";
import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { Notice } from "~/app/services/notice";

import { errorText, flashNotice } from "~/app/services/notice";
import { savePDF } from "~/app/services/transfer";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** What each intent does to window `win`, answering what to tell the user, in `intl`'s language. */
const INTENTS: Record<string, (win: windows.AppWindow, intl: I18n) => Promise<Notice | undefined>> =
	{
		focus: (win, intl) => refusal(win.focus(), intl),
		center: (win, intl) => refusal(win.center(), intl),
		minimize: (win, intl) => refusal(win.setMinimized(true), intl),
		"on-top": (win, intl) => refusal(win.setAlwaysOnTop(true), intl),
		"not-on-top": (win, intl) => refusal(win.setAlwaysOnTop(false), intl),
		fullscreen: (win, intl) => refusal(toggleFullScreen(win), intl),
		merge: (win, intl) => refusal(win.mergeAllWindows(), intl),
		print: (win, intl) => refusal(win.print(), intl),
		pdf: (win, intl) => savePDF(win, intl),
		close: (win, intl) => refusal(win.close(), intl),
	};

/** Moves `win` into full screen, or out of it when it is there already. */
async function toggleFullScreen(win: windows.AppWindow): Promise<Result<void, NativeError>> {
	let info = await win.info();
	if (isFailure(info)) return info;
	return win.setFullScreen(!info.data.fullScreen);
}

/** A notice saying why macOS refused `call`, or `undefined` once it succeeded. */
async function refusal(
	call: Promise<Result<unknown, NativeError>>,
	intl: I18n,
): Promise<Notice | undefined> {
	let done = await call;
	return isFailure(done)
		? {
				kind: "warning",
				title: intl.t("notices.windowRefused"),
				body: errorText(intl.t, done.error),
			}
		: undefined;
}

/** Runs the posted intent on window `:id` and comes back to the list, saying why when it failed. */
export default createAction(routes.window, async (ctx) => {
	let params = s.parseSafe(s.object({ id: s.string() }), ctx.params);
	let form = await ctx.request.formData();
	let intent = form.get("intent");
	let run =
		typeof intent === "string" && Object.hasOwn(INTENTS, intent) ? INTENTS[intent] : undefined;
	let notice =
		!params.success || run === undefined
			? undefined
			: await run(windows.get(params.value.id), ctx.intl);
	if (notice !== undefined) flashNotice(ctx.session, notice);
	return redirectTo(ctx.request, routes.windows.href());
});
