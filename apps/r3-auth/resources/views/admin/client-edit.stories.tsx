/**
 * The client edit form: filled from the stored client, and given back with what to fix.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { clientFormLabels } from "~/app/http/view-models/client-form";
import { logoField } from "~/app/http/view-models/logo-field";
import { STORY_CONTEXT, STORY_PICTURE } from "~/app/test/stories";
import { CLIENT } from "~/resources/views/admin/client-detail.stories";
import ClientEditView from "~/resources/views/admin/client-edit";

const { t } = STORY_CONTEXT.intl;

/** The words of one address that only this form asks for. */
function addressField(
	name:
		| "backchannelLogoutUri"
		| "frontchannelLogoutUri"
		| "securityEventsUri"
		| "supportUri"
		| "resourceUri",
) {
	return {
		label: t(`admin.clients.form.${name}.label`),
		placeholder: t(`admin.clients.form.${name}.placeholder`),
		help: t(`admin.clients.form.${name}.help`),
	};
}

/** The props every state of the form shares. */
const FORM = {
	labels: {
		...clientFormLabels(STORY_CONTEXT),
		notifications: {
			title: t("admin.clients.sections.notifications"),
			description: t("admin.clients.form.notifications"),
			backchannelLogoutUri: addressField("backchannelLogoutUri"),
			backchannelSessionRequired: t("admin.clients.form.backchannelLogoutSessionRequired.label"),
			frontchannelLogoutUri: addressField("frontchannelLogoutUri"),
			frontchannelSessionRequired: t("admin.clients.form.frontchannelLogoutSessionRequired.label"),
			securityEventsUri: addressField("securityEventsUri"),
		},
		support: {
			title: t("admin.clients.sections.support"),
			description: t("admin.clients.form.support"),
			supportUri: addressField("supportUri"),
		},
		agents: {
			title: t("admin.clients.sections.agents"),
			description: t("admin.clients.form.agents"),
			resourceUri: addressField("resourceUri"),
		},
	},
	detailHref: `/admin/clients/${CLIENT.id}`,
	logo: { ...logoField(STORY_CONTEXT, { name: CLIENT.name }), src: STORY_PICTURE },
};

export default {
	filled: () => <ClientEditView {...FORM} client={CLIENT} />,
	refused: () => (
		<ClientEditView
			{...FORM}
			client={{
				...CLIENT,
				name: "",
				supportUri: "reader.example.com/support",
				redirectUris: ["https://reader.example.com/callback", "localhost:3000"],
			}}
			logo={{ ...FORM.logo, error: t("admin.clients.form.logo.errors.again") }}
			issues={[
				{ message: t("admin.clients.form.errors.name"), path: ["name"] },
				{ message: t("admin.clients.form.errors.redirectUri"), path: ["redirectUri", 1] },
				{ message: t("admin.clients.form.errors.supportUri"), path: ["supportUri"] },
			]}
		/>
	),
} satisfies Stories;
