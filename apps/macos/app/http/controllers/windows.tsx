/**
 * The Windows page, listing what macOS reports as open right now, with how many tabs each
 * window's group holds, so it stays right as windows and tabs open and close.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { windows } from "@sdxc/desktop/native";
import { isSuccess } from "@sdxc/result";
import { createAction } from "remix/router";

import type { ListedWindow } from "~/resources/views/windows";

import { takeNotice } from "~/app/services/notice";
import WindowsView from "~/resources/views/windows";
import routes from "~/routes/web";

import { page } from "./page";

/** `open` with the number of tabs in each window's group; one that macOS cannot count has one. */
async function withTabs(open: windows.WindowInfo[]): Promise<ListedWindow[]> {
	return Promise.all(
		open.map(async (window) => {
			let tabs = await windows.tabs(window.id);
			return { ...window, tabs: isSuccess(tabs) ? tabs.data.length : 1 };
		}),
	);
}

/** GET /windows. */
export default createAction(routes.windows, async (ctx) => {
	let open = await windows.list();
	return page(
		"Windows",
		<WindowsView
			windows={isSuccess(open) ? await withTabs(open.data) : null}
			notice={takeNotice(ctx.session)}
		/>,
	);
});
