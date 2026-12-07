/**
 * The echo socket the About page talks to: a page's `new WebSocket("/socket/echo")` is
 * accepted here, welcomed, and every message it sends comes back in capitals. Any other
 * request to the path is refused with 426.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { upgradeWebSocket } from "@sdxc/desktop";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { echo } from "~/app/services/echo";
import routes from "~/routes/web";

/** GET /socket/echo. */
export default createAction(routes.echo, (ctx) => {
	let upgrade = upgradeWebSocket(ctx.request);
	if (isFailure(upgrade)) {
		return new Response(ctx.intl.t("echo.upgrade"), { status: 426 });
	}
	echo(upgrade.data.socket, ctx.intl.t("echo.welcome"));
	return upgrade.data.response;
});
