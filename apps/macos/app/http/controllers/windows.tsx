/**
 * The Windows page, listing what macOS reports as open right now, so it stays right as
 * windows open and close from menus, the dock or another window.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { windows } from "@sdxc/desktop/native";
import { isSuccess } from "@sdxc/result";
import { createAction } from "remix/router";

import { takeNotice } from "~/app/services/notice";
import WindowsView from "~/resources/views/windows";
import routes from "~/routes/web";

import { page } from "./page";

/** GET /windows. */
export default createAction(routes.windows, async (ctx) => {
	let open = await windows.list();
	return page(
		"Windows",
		<WindowsView windows={isSuccess(open) ? open.data : null} notice={takeNotice(ctx.session)} />,
	);
});
