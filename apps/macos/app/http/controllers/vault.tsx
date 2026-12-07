/**
 * The private note page and its save action, both behind the vault's Touch ID check, so
 * every request that reaches them comes from someone who passed it in the last minutes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { createController } from "remix/router";

import { errorText, flashNotice, takeNotice } from "~/app/services/notice";
import { readPrivateNote, savePrivateNote, showUnlocked } from "~/app/services/vault";
import VaultView from "~/resources/views/vault";
import routes from "~/routes/web";

import { page, redirectTo } from "./page";

export default createController(routes.vault, {
	actions: {
		/** Shows the note from the keychain and the open lock in the menu bar. */
		async index(ctx) {
			await showUnlocked();
			let note = await readPrivateNote(ctx.intl);
			return page(
				ctx.intl,
				ctx.intl.t("titles.vault"),
				<VaultView note={note} notice={takeNotice(ctx.session)} />,
			);
		},
		/** Saves the posted note to the keychain, or deletes it when blank. */
		async action(ctx) {
			let form = await ctx.request.formData();
			let secret = form.get("secret");
			let saved = await savePrivateNote(ctx.intl, typeof secret === "string" ? secret : "");
			flashNotice(
				ctx.session,
				isFailure(saved)
					? {
							kind: "warning",
							title: ctx.intl.t("notices.vaultRefused"),
							body: errorText(ctx.intl.t, saved.error),
						}
					: { kind: "tip", title: ctx.intl.t("notices.vaultSaved") },
			);
			return redirectTo(ctx.request, routes.vault.index.href());
		},
	},
});
