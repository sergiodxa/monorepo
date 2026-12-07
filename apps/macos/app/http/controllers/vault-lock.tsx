/**
 * The lock button: the vault forgets the passed check, so the next visit asks for Touch ID.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { flashNotice } from "~/app/services/notice";
import { lock } from "~/app/services/vault";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** Locks the vault and goes home, since the vault itself would ask again at once. */
export default createAction(routes.vaultLock, async (ctx) => {
	await lock();
	flashNotice(ctx.session, { kind: "tip", title: ctx.intl.t("notices.vaultLocked") });
	return redirectTo(ctx.request, routes.home.index.href());
});
