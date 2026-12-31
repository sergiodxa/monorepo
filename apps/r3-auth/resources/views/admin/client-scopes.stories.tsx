/**
 * The permissions an app offers: none listed yet, several, and a refused one back in its dialog as
 * it was typed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { CLIENT_SCOPE_TEXT_MAX_LENGTH } from "~/app/http/validators/admin";
import { STORY_CONTEXT } from "~/app/test/stories";
import { ClientScopesSection } from "~/resources/views/admin/client-scopes";

const { t } = STORY_CONTEXT.intl;

/** The words of one field of the dialog. */
function field(name: "name" | "label" | "description"): ClientScopesSection.Field {
	return {
		label: t(`admin.clients.scopes.create.${name}.label`),
		placeholder: t(`admin.clients.scopes.create.${name}.placeholder`),
		help: t(`admin.clients.scopes.create.${name}.help`),
	};
}

/** One permission as its row shows it. */
function scopeRow(scope: Omit<ClientScopesSection.Row, "confirmation">): ClientScopesSection.Row {
	return {
		...scope,
		confirmation: {
			title: t("admin.clients.scopes.remove.title", { name: scope.label }),
			description: t("admin.clients.scopes.remove.description"),
			confirm: t("admin.clients.scopes.remove.confirm"),
			cancel: t("admin.cancel"),
		},
	};
}

/** The section of an app that lists two permissions. */
export const SCOPES_SECTION: ClientScopesSection.Props = {
	editable: true,
	refused: null,
	textMaxLength: CLIENT_SCOPE_TEXT_MAX_LENGTH,
	scopes: [
		scopeRow({
			id: "0198c1f2-5d0a-7c3a-9a44-1f0d2c9b7e20",
			name: "articles:read",
			label: "See your saved articles",
			description: null,
			makesChanges: false,
		}),
		scopeRow({
			id: "0198c1f2-5d0a-7c3a-9a44-1f0d2c9b7e21",
			name: "articles:write",
			label: "Add, edit and delete your saved articles",
			description: "Deleting an article also deletes its notes.",
			makesChanges: true,
		}),
	],
	labels: {
		title: t("admin.clients.scopes.title"),
		description: t("admin.clients.scopes.description"),
		empty: t("admin.clients.scopes.empty"),
		makesChanges: t("admin.clients.scopes.makesChanges"),
		remove: t("admin.clients.scopes.remove.action"),
		create: {
			action: t("admin.clients.scopes.create.action"),
			title: t("admin.clients.scopes.create.title"),
			name: field("name"),
			label: field("label"),
			description: field("description"),
			makesChanges: t("admin.clients.scopes.create.makesChanges"),
			submit: t("admin.clients.scopes.create.submit"),
			cancel: t("admin.cancel"),
		},
	},
};

export default {
	empty: () => <ClientScopesSection {...SCOPES_SECTION} scopes={[]} />,
	several: () => <ClientScopesSection {...SCOPES_SECTION} />,
	nameTaken: () => (
		<ClientScopesSection
			{...SCOPES_SECTION}
			refused={{
				name: "articles:write",
				label: "Change your saved articles",
				description: "",
				makesChanges: true,
				field: "name",
				message: t("admin.clients.scopes.errors.taken"),
			}}
		/>
	),
} satisfies Stories;
