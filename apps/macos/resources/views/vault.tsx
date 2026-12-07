/**
 * The private note page: the note the keychain holds in a field that saves back to it,
 * and a button that locks the vault so the next visit asks for Touch ID again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { intl } from "@sdxc/i18n/ui";
import { hstack, vstack } from "@sdxc/u/layout";
import { Button } from "@sdxc/ui/button";
import { Heading } from "@sdxc/ui/heading";
import { Label } from "@sdxc/ui/label";
import { Text } from "@sdxc/ui/text";
import { TextArea } from "@sdxc/ui/textarea";

import type { Notice } from "~/app/services/notice";

import NoticeCallout from "~/resources/views/notice";
import routes from "~/routes/web";

namespace VaultView {
	export interface Props {
		/** The note from the keychain, empty when none is saved. */
		note: string;
		notice: Notice | undefined;
	}
}

/** Renders the note and its controls under the last notice. */
export default function VaultView(handle: Handle<VaultView.Props>) {
	return () => {
		let { note, notice } = handle.props;
		let { t } = intl(handle);
		return (
			<div mix={vstack({ gap: 5, align: "stretch" })}>
				<div mix={vstack({ gap: 2, align: "stretch" })}>
					<Heading size="display">{t("vault.heading")}</Heading>
					<Text>{t("vault.intro")}</Text>
				</div>
				<NoticeCallout notice={notice} />
				<div mix={vstack({ gap: 3, align: "stretch" })}>
					<form
						method="post"
						action={routes.vault.action.href()}
						mix={vstack({ gap: 2, align: "stretch" })}
					>
						<Label htmlFor="secret">{t("vault.label")}</Label>
						<TextArea id="secret" name="secret" rows={5} defaultValue={note} />
						<div mix={hstack({ gap: 3 })}>
							<Button type="submit" color="brand">
								{t("vault.save")}
							</Button>
						</div>
					</form>
					<form method="post" action={routes.vaultLock.href()}>
						<Button type="submit">{t("vault.lock")}</Button>
					</form>
				</div>
			</div>
		);
	};
}
