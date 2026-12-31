/**
 * A client's secrets: several, the last one, which stays, what a viewer who changes nothing sees,
 * and a refused name back in its dialog.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { AdminView } from "~/app/http/view-models/admin";

import { CLIENT_SECRET_NAME_MAX_LENGTH } from "~/app/models/client-secrets";
import { STORY_CONTEXT } from "~/app/test/stories";
import { ClientSecretsSection } from "~/resources/views/admin/client-secrets";
import { revokeSecretCopy } from "~/resources/views/admin/confirm-dialog.stories";

const { t } = STORY_CONTEXT.intl;

/** The words of the section. */
export const SECRETS_LABELS: ClientSecretsSection.Labels = {
	title: t("admin.clients.secrets.title"),
	description: t("admin.clients.secrets.description"),
	revoke: t("admin.clients.secrets.revoke.action"),
	create: {
		action: t("admin.clients.secrets.create.action"),
		title: t("admin.clients.secrets.create.title"),
		name: t("admin.clients.secrets.create.name"),
		placeholder: t("admin.clients.secrets.create.placeholder"),
		help: t("admin.clients.secrets.create.help"),
		submit: t("admin.clients.secrets.create.submit"),
		cancel: t("admin.cancel"),
	},
};

/** A name nearly as long as one may be. */
const LONG_NAME = "production-south-america-read-replica-background-workers-2026";

/** A client's secrets: in use, with a long name, and not used yet. */
export const SECRETS: AdminView.ClientSecretRow[] = [
	{
		id: "0198c1f2-2c4e-7c3a-9a44-1f0d2c9b7e10",
		name: "Production",
		ending: "9a1c",
		facts: [
			t("admin.clients.secrets.createdOn", { date: "Mar 14, 2026" }),
			t("admin.clients.secrets.lastUsedOn", { date: "Dec 10, 2026" }),
		],
		confirmation: revokeSecretCopy("Production"),
	},
	{
		id: "0198c1f2-2c4e-7c3a-9a44-1f0d2c9b7e11",
		name: LONG_NAME,
		ending: "77e0",
		facts: [
			t("admin.clients.secrets.createdOn", { date: "Oct 2, 2026" }),
			t("admin.clients.secrets.lastUsedOn", { date: "Dec 9, 2026" }),
		],
		confirmation: revokeSecretCopy(LONG_NAME),
	},
	{
		id: "0198c1f2-2c4e-7c3a-9a44-1f0d2c9b7e12",
		name: "Staging",
		ending: "b04d",
		facts: [
			t("admin.clients.secrets.createdOn", { date: "Dec 8, 2026" }),
			t("admin.clients.secrets.neverUsed"),
		],
		confirmation: revokeSecretCopy("Staging"),
	},
];

/** The props every state of the section shares. */
const SECTION = {
	labels: SECRETS_LABELS,
	secrets: SECRETS,
	intl: STORY_CONTEXT.intl,
	actions: { update: true, delete: true },
	nameMaxLength: CLIENT_SECRET_NAME_MAX_LENGTH,
	refused: null,
};

export default {
	several: () => <ClientSecretsSection {...SECTION} />,
	lastOne: () => <ClientSecretsSection {...SECTION} secrets={SECRETS.slice(0, 1)} />,
	readOnly: () => (
		<ClientSecretsSection
			{...SECTION}
			secrets={SECRETS.slice(0, 1)}
			actions={{ update: false, delete: false }}
		/>
	),
	nameRefused: () => (
		<ClientSecretsSection
			{...SECTION}
			refused={{ name: "", message: t("admin.clients.secrets.create.error") }}
		/>
	),
} satisfies Stories;
