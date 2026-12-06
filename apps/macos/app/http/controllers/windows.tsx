/**
 * The Windows page, listing what macOS reports as open right now, with how many tabs each
 * window's group holds, so it stays right as windows and tabs open and close.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as windows from "@sdxc/desktop/macos/windows";
import { isSuccess } from "@sdxc/result";
import { createAction } from "remix/router";

import type { ListedWindow } from "~/resources/views/windows";

import { takeNotice } from "~/app/services/notice";
import WindowsView from "~/resources/views/windows";
import routes from "~/routes/web";

import { page } from "./page";

/**
 * Each of `open` with its state and the number of tabs in its group; a window that closed
 * while the page was asking drops out, and one whose tabs macOS cannot count has one.
 */
async function describe(open: windows.AppWindow[]): Promise<ListedWindow[]> {
	let listed = await Promise.all(
		open.map(async (win) => {
			let [info, tabs] = await Promise.all([win.info(), win.tabs()]);
			if (!isSuccess(info)) return null;
			return { ...info.data, id: win.id, tabs: isSuccess(tabs) ? tabs.data.length : 1 };
		}),
	);
	return listed.filter((window) => window !== null);
}

/** GET /windows. */
export default createAction(routes.windows, async (ctx) => {
	let open = await windows.list();
	return page(
		ctx.intl,
		ctx.intl.t("titles.windows"),
		<WindowsView
			windows={isSuccess(open) ? await describe(open.data) : null}
			notice={takeNotice(ctx.session)}
		/>,
	);
});
