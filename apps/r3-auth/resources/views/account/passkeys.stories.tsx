/**
 * The passkeys of an account: the way to a first one, a list with a suspended one, a new name that
 * was refused in its dialog, and a passkey the server refused to add.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT } from "~/app/test/stories";
import PasskeysView from "~/resources/views/account/passkeys";

/** Reads the texts the controller reads. */
const { t } = STORY_CONTEXT.intl;

/** The page before there is any passkey, with a sample challenge so the browser's prompt opens. */
const PAGE = {
	error: null,
	enrol: {
		action: "/account/passkeys",
		options: JSON.stringify({
			challenge: "c2FtcGxlLWNoYWxsZW5nZQ",
			rp: { id: "localhost", name: "Auth" },
			user: { id: "c2FtcGxlLXVzZXI", name: "ada@example.com", displayName: "Ada Lovelace" },
			pubKeyCredParams: [{ type: "public-key", alg: -7 }],
		}),
		label: t("passkeys.enrol.label"),
		unsupported: t("passkeys.enrol.unsupported"),
		failed: t("passkeys.enrol.failed"),
	},
	empty: { title: t("passkeys.empty.title"), description: t("passkeys.empty.description") },
	refusedRename: null,
	labels: {
		suspended: t("passkeys.suspended"),
		rename: {
			action: t("passkeys.rename.action"),
			title: t("passkeys.rename.title"),
			field: t("passkeys.rename.field"),
			submit: t("passkeys.rename.submit"),
		},
		remove: {
			action: t("passkeys.remove.action"),
			title: t("passkeys.remove.title"),
			submit: t("passkeys.remove.submit"),
		},
		cancel: t("passkeys.cancel"),
	},
	passkeys: [],
};

/** A passkey in use, one never used, and one the server suspended. */
const PASSKEYS = [
	{
		id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e41",
		name: "Ada's phone",
		addedOn: t("passkeys.addedOn", { date: "Mar 3, 2026" }),
		lastUsed: t("passkeys.lastUsedOn", { date: "Dec 10, 2026" }),
		suspended: false,
		removeDescription: t("passkeys.remove.description", { name: "Ada's phone" }),
	},
	{
		id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e42",
		name: "Security key in the desk drawer",
		addedOn: t("passkeys.addedOn", { date: "Nov 21, 2026" }),
		lastUsed: t("passkeys.neverUsed"),
		suspended: false,
		removeDescription: t("passkeys.remove.description", {
			name: "Security key in the desk drawer",
		}),
	},
	{
		id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e43",
		name: "Old laptop",
		addedOn: t("passkeys.addedOn", { date: "Jan 20, 2026" }),
		lastUsed: t("passkeys.lastUsedOn", { date: "Feb 11, 2026" }),
		suspended: true,
		removeDescription: t("passkeys.remove.description", { name: "Old laptop" }),
	},
];

export default {
	empty: () => <PasskeysView {...PAGE} />,
	list: () => <PasskeysView {...PAGE} passkeys={PASSKEYS} />,
	renameRefused: () => (
		<PasskeysView
			{...PAGE}
			passkeys={PASSKEYS}
			refusedRename={{
				passkeyId: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e42",
				name: " ",
				message: t("passkeys.errors.invalid"),
			}}
		/>
	),
	enrolRefused: () => (
		<PasskeysView {...PAGE} passkeys={PASSKEYS} error={t("passkeys.errors.duplicate")} />
	),
} satisfies Stories;
