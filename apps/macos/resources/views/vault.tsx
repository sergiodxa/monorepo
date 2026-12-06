/**
 * The private note page. Locked, it offers Touch ID; unlocked, it shows the note the
 * keychain holds in a field that saves back to it, and a button to lock again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { hstack, vstack } from "@sdxc/u/layout";
import { Button } from "@sdxc/ui/button";
import { Heading } from "@sdxc/ui/heading";
import { Label } from "@sdxc/ui/label";
import { Text } from "@sdxc/ui/text";
import { TextArea } from "@sdxc/ui/textarea";

import type { Notice } from "~/app/services/notice";
import type { Biometry } from "~/app/services/vault";

import NoticeCallout from "~/resources/views/notice";
import routes from "~/routes/web";

namespace VaultView {
	export interface Props {
		/** The note from the keychain once unlocked; `null` while the vault is locked. */
		note: string | null;
		/** The biometry this Mac offers, which names the unlock button. */
		biometry: Biometry;
		notice: Notice | undefined;
	}
}

/** The unlock button's name for this Mac's biometry. */
function unlockLabel(biometry: Biometry): string {
	if (biometry === "touchID") return "Unlock with Touch ID";
	if (biometry === "opticID") return "Unlock with Optic ID";
	return "Unlock with your password";
}

/** Renders the locked prompt or the unlocked note, under the last notice. */
export default function VaultView(handle: Handle<VaultView.Props>) {
	return () => {
		let { biometry, note, notice } = handle.props;
		return (
			<div mix={vstack({ gap: 5, align: "stretch" })}>
				<div mix={vstack({ gap: 2, align: "stretch" })}>
					<Heading size="display">Private note</Heading>
					<Text>Kept in the macOS keychain, and shown only after you unlock it.</Text>
				</div>
				<NoticeCallout notice={notice} />
				{note === null ? (
					<form method="post" action={routes.vaultUnlock.href()}>
						<Button type="submit" color="brand">
							{unlockLabel(biometry)}
						</Button>
					</form>
				) : (
					<div mix={vstack({ gap: 3, align: "stretch" })}>
						<form
							method="post"
							action={routes.vault.action.href()}
							mix={vstack({ gap: 2, align: "stretch" })}
						>
							<Label htmlFor="secret">Note</Label>
							<TextArea id="secret" name="secret" rows={5} defaultValue={note} />
							<div mix={hstack({ gap: 3 })}>
								<Button type="submit" color="brand">
									Save to keychain
								</Button>
							</div>
						</form>
						<form method="post" action={routes.vaultLock.href()}>
							<Button type="submit">Lock</Button>
						</form>
					</div>
				)}
			</div>
		);
	};
}
