/**
 * The fields that ask for support access: as they start, with an app that already has a request,
 * and with no permission ticked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { Form } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import type { AppScope } from "~/app/services/app-scopes";

import { STORY_CONTEXT } from "~/app/test/stories";
import {
	SupportAppRow,
	SupportReasonRow,
	SupportScopesRow,
} from "~/resources/views/admin/support-fields";

const { t } = STORY_CONTEXT.intl;

/** An app that lists its permissions, and one that offers the two general ones. */
export const SUPPORT_APPS: { id: string; name: string; scopes: AppScope[] }[] = [
	{
		id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55",
		name: "Reader",
		scopes: [
			{
				name: "articles:read",
				label: "See your saved articles",
				description: null,
				makesChanges: false,
			},
			{
				name: "articles:write",
				label: "Add, edit and delete your saved articles",
				description: "Deleting an article also deletes its notes.",
				makesChanges: true,
			},
		],
	},
	{
		id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e57",
		name: "Uptime",
		scopes: [
			{
				name: "view",
				label: t("appScopes.view", { app: "Uptime" }),
				description: null,
				makesChanges: false,
			},
			{
				name: "change",
				label: t("appScopes.change.label"),
				description: t("appScopes.change.help", { app: "Uptime" }),
				makesChanges: true,
			},
		],
	},
];

/** The words of the three fields. */
export const SUPPORT_LABELS = {
	app: { label: t("admin.support.form.app.label"), help: t("admin.support.form.app.help") },
	reason: {
		label: t("admin.support.form.reason.label"),
		help: t("admin.support.form.reason.help"),
		placeholder: t("admin.support.form.reason.placeholder"),
	},
	scopes: {
		label: t("admin.support.form.scopes.label"),
		help: t("admin.support.form.scopes.help"),
	},
};

/** What was typed before the form was refused. */
const REASON = "You wrote that an article is missing, and we want to see why.";

/** The three fields in the form and card they are part of. */
function SupportForm(
	handle: Handle<{ issues?: Form.Issue[]; appId?: string; reason?: string; ticked?: string[] }>,
) {
	return () => {
		let { issues, appId, reason, ticked } = handle.props;
		return (
			<Form method="post" issues={issues}>
				<SettingsSection save="none">
					<SettingsSection.Card>
						<SupportAppRow label={SUPPORT_LABELS.app} apps={SUPPORT_APPS} value={appId} />
						<SupportReasonRow label={SUPPORT_LABELS.reason} value={reason} />
						<SupportScopesRow label={SUPPORT_LABELS.scopes} apps={SUPPORT_APPS} ticked={ticked} />
					</SettingsSection.Card>
				</SettingsSection>
			</Form>
		);
	};
}

export default {
	empty: () => <SupportForm />,
	alreadyAsked: () => (
		<SupportForm
			appId="0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e57"
			reason={REASON}
			issues={[{ message: t("admin.support.form.errors.open"), path: ["clientId"] }]}
		/>
	),
	noPermission: () => (
		<SupportForm
			reason={REASON}
			ticked={[]}
			issues={[{ message: t("admin.support.form.errors.scopes"), path: ["scope"] }]}
		/>
	),
} satisfies Stories;
