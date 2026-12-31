/**
 * Dashboard quick-check fragment controller. GET /app/:team/dashboard/quick-ping —
 * renders the header's URL bar with the previous check's result right after it, with no
 * document shell, so the dashboard's quick-ping `Frame` swaps it in on its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { getContext } from "remix/middleware/async-context";
import { createAction } from "remix/router";
import { Session } from "remix/session";

import type { QuickPingOutcome } from "~/app/http/controllers/actions/ping";

import { QUICK_PING_RESULT } from "~/app/http/controllers/actions/ping";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import QuickPingBar from "~/resources/views/dashboard/quick-ping-bar";
import routes from "~/routes/web";

/** GET /app/:team/dashboard/quick-ping — the header's quick-check bar, fragment-only. */
export default createAction(routes.app.team.dashboard.quickPing, {
	middleware: [requireUser, requireTeam],
	handler: async () => {
		let ctx = getContext();

		/**
		 * Read and removed together, the only place either happens, so the very next
		 * reload renders a clean empty form and the answer appears exactly once. The
		 * explicit `unset` call is what makes the timing work; see {@link QUICK_PING_RESULT} for why.
		 */
		let session = ctx.get(Session);
		let outcome = session?.get(QUICK_PING_RESULT) as QuickPingOutcome | undefined;
		if (outcome) session?.unset(QUICK_PING_RESULT);

		return ctx.render(<QuickPingBar outcome={outcome} team={ctx.team} intl={ctx.intl} />);
	},
});
