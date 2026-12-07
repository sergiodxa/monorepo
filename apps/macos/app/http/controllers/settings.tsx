/**
 * The Settings button. Settings live in the native Settings window macOS draws from the
 * app's declaration, so this opens it and redirects home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as settings from "@sdxc/desktop/macos/settings";
import { createRedirectResponse } from "remix/response/redirect";
import { createAction } from "remix/router";

import routes from "~/routes/web";

/** Opens the Settings window and redirects home with 303; outside the app it only redirects. */
export default createAction(routes.settings, async (ctx) => {
	await settings.open();
	return createRedirectResponse(new URL(routes.home.index.href(), ctx.request.url), {
		status: 303,
		headers: { "cache-control": "no-store" },
	});
});
