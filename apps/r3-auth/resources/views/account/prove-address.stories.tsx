/**
 * Proving an address: a new one for the account or the first backup, one that was refused, the code
 * sent to it, a wrong code, and the confirmation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { EMAIL_CODE_LENGTH } from "~/app/services/email-code-sign-in";
import { STORY_CONTEXT } from "~/app/test/stories";
import ProveAddressView from "~/resources/views/account/prove-address";

/** Reads the texts the controller reads. */
const { t } = STORY_CONTEXT.intl;

/** Where the change of the account's address posts. */
const ACTION = "/account/email";

/** The step that takes the new address. */
const ADDRESS = {
	kind: "address" as const,
	current: { label: t("changeEmail.current"), value: "ada@example.com" },
	next: { label: t("changeEmail.next"), hint: t("changeEmail.hint"), value: "", error: null },
	submit: t("changeEmail.send"),
	cancel: t("changeEmail.cancel"),
};

/** The step that takes the code. */
const CODE = {
	kind: "code" as const,
	label: t("changeEmail.code.label"),
	hint: t("changeEmail.code.sent", { address: "ada.lovelace@example.org" }),
	digits: Array.from({ length: EMAIL_CODE_LENGTH }, (_, index) =>
		t("codeField.digit", { position: index + 1, length: EMAIL_CODE_LENGTH }),
	),
	error: null,
	submit: t("changeEmail.code.submit"),
	restart: t("changeEmail.code.restart"),
};

export default {
	newAddress: () => <ProveAddressView action={ACTION} state={ADDRESS} />,
	addressRefused: () => (
		<ProveAddressView
			action={ACTION}
			state={{
				...ADDRESS,
				next: { ...ADDRESS.next, value: "ada@example.com", error: t("changeEmail.errors.same") },
			}}
		/>
	),
	firstBackup: () => (
		<ProveAddressView
			action="/account/backup-email"
			state={{
				kind: "address",
				current: null,
				next: { label: t("backupEmail.next"), hint: t("backupEmail.hint"), value: "", error: null },
				submit: t("backupEmail.send"),
				cancel: t("backupEmail.cancel"),
			}}
		/>
	),
	codeSent: () => <ProveAddressView action={ACTION} state={CODE} />,
	codeRefused: () => (
		<ProveAddressView
			action={ACTION}
			state={{ ...CODE, error: t("authorize.errors.codeInvalid", { attempts: 3 }) }}
		/>
	),
	changed: () => (
		<ProveAddressView
			action={ACTION}
			state={{
				kind: "changed",
				title: t("changeEmail.changed.title", { address: "ada.lovelace@example.org" }),
				description: t("changeEmail.changed.warned"),
				action: t("changeEmail.changed.action"),
			}}
		/>
	),
} satisfies Stories;
