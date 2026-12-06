/**
 * The lock button: the private note hides again until the next Touch ID unlock.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { flashNotice } from "~/app/services/notice";
import { lock } from "~/app/services/vault";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** Locks the vault and comes back to it. */
export default createAction(routes.vaultLock, async (ctx) => {
	await lock();
	flashNotice(ctx.session, { kind: "tip", title: "Locked" });
	return redirectTo(ctx.request, routes.vault.index.href());
});
