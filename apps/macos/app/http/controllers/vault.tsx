/**
 * The private note page and its save action. The note comes from the keychain only
 * while the Touch ID unlock lasts; a save while locked is refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { createController } from "remix/router";

import { flashNotice, takeNotice } from "~/app/services/notice";
import { biometry, isUnlocked, readPrivateNote, savePrivateNote } from "~/app/services/vault";
import VaultView from "~/resources/views/vault";
import routes from "~/routes/web";

import { page, redirectTo } from "./page";

export default createController(routes.vault, {
	actions: {
		/** Shows the note when unlocked, or the unlock button with this Mac's biometry named. */
		async index(ctx) {
			let note = isUnlocked() ? await readPrivateNote() : null;
			return page(
				"Private note",
				<VaultView note={note} biometry={await biometry()} notice={takeNotice(ctx.session)} />,
			);
		},
		/** Saves the posted note to the keychain, or deletes it when blank; a locked vault refuses. */
		async action(ctx) {
			if (!isUnlocked()) {
				flashNotice(ctx.session, { kind: "warning", title: "Unlock the vault before saving" });
				return redirectTo(ctx.request, routes.vault.index.href());
			}
			let form = await ctx.request.formData();
			let secret = form.get("secret");
			let saved = await savePrivateNote(typeof secret === "string" ? secret : "");
			flashNotice(
				ctx.session,
				isFailure(saved)
					? { kind: "warning", title: "The keychain refused the note", body: saved.error.message }
					: { kind: "tip", title: "Saved to the keychain" },
			);
			return redirectTo(ctx.request, routes.vault.index.href());
		},
	},
});
