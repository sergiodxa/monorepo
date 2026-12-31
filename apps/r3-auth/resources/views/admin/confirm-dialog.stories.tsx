/**
 * The confirmation in front of an action that takes something away, open as its button leaves it:
 * for a client, and naming something long.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT } from "~/app/test/stories";
import ReopenDialog from "~/resources/components/reopen-dialog";
import { ConfirmDialog } from "~/resources/views/admin/confirm-dialog";

const { t } = STORY_CONTEXT.intl;

/** The confirmation in front of deleting the client called `name`. */
export function deleteClientCopy(name: string): ConfirmDialog.Copy {
	return {
		title: t("admin.clients.delete.title", { name }),
		description: t("admin.clients.delete.description"),
		confirm: t("admin.clients.delete.action"),
		cancel: t("admin.cancel"),
	};
}

/** The confirmation in front of revoking the secret called `name`. */
export function revokeSecretCopy(name: string): ConfirmDialog.Copy {
	return {
		title: t("admin.clients.secrets.revoke.title", { name }),
		description: t("admin.clients.secrets.revoke.description"),
		confirm: t("admin.clients.secrets.revoke.confirm"),
		cancel: t("admin.cancel"),
	};
}

export default {
	open: () => (
		<>
			<ConfirmDialog
				id="delete-client"
				copy={deleteClientCopy("Reader")}
				fields={{ intent: "delete" }}
			/>
			<ReopenDialog id="delete-client" />
		</>
	),
	longName: () => (
		<>
			<ConfirmDialog
				id="revoke-secret"
				copy={revokeSecretCopy("production-south-america-read-replica-background-workers-2026")}
				fields={{ intent: "revoke-secret", secretId: "0198c1f2-2c4e-7c3a-9a44-1f0d2c9b7e10" }}
			/>
			<ReopenDialog id="revoke-secret" />
		</>
	),
} satisfies Stories;
