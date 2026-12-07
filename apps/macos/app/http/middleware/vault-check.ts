/**
 * The Touch ID check in front of the private note: navigating to the vault prompts, and a
 * cancelled or failed check sends the user home with a notice saying why, so the vault's
 * controller only ever runs for someone who passed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import * as auth from "@sdxc/desktop/macos/auth";
import { Session } from "remix/session";

import { redirectTo } from "~/app/http/controllers/page";
import { errorText, flashNotice } from "~/app/services/notice";
import { VAULT_CHECK } from "~/app/services/vault";
import routes from "~/routes/web";

/**
 * The vault's guard, for its route's `lazy()` middleware. Runs after the app's `i18n()`, whose
 * translator words the Touch ID prompt and the notice a refused check flashes.
 */
export default function vaultCheck(): Middleware {
	return (context, next) => {
		let { t } = context.intl;
		let check = auth.guard({
			...VAULT_CHECK,
			reason: t("vault.reason"),
			onFailure(failed, error) {
				let session = failed.get(Session);
				if (session !== undefined) {
					flashNotice(session, {
						kind: "warning",
						title: t("notices.vaultStayedLocked"),
						body: errorText(t, error),
					});
				}
				return redirectTo(failed.request, routes.home.index.href());
			},
		});
		return check(context, next);
	};
}
