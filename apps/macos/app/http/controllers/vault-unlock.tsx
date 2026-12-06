/**
 * The unlock button: macOS shows its Touch ID prompt (or asks for the password), and a
 * success unlocks the private note for a few minutes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { flashNotice } from "~/app/services/notice";
import { unlock } from "~/app/services/vault";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** Asks for Touch ID and comes back to the vault, saying why when it stayed locked. */
export default createAction(routes.vaultUnlock, async (ctx) => {
	let unlocked = await unlock();
	if (isFailure(unlocked)) {
		flashNotice(ctx.session, {
			kind: "warning",
			title: "The vault stayed locked",
			body: unlocked.error.message,
		});
	}
	return redirectTo(ctx.request, routes.vault.index.href());
});
