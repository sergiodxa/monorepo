/**
 * Words the section of a client's page where its permissions are added and removed,
 * and keeps a refused one as it was typed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { SelectClientScope } from "~/database/schema";
import type { ClientScopesSection } from "~/resources/views/admin/client-scopes";

import { CLIENT_SCOPE_TEXT_MAX_LENGTH } from "~/app/http/validators/admin";
import { typedValue } from "~/app/http/view-models/typed-value";

/** Why a permission was not added. */
export type ScopeProblem = "name" | "taken" | "label";

/** The submission that was refused, with why. */
export function refusedScope(ctx: AppContext, problem: ScopeProblem): ClientScopesSection.Refused {
	return {
		name: typedValue(ctx.formData, "name"),
		label: typedValue(ctx.formData, "label"),
		description: typedValue(ctx.formData, "description"),
		makesChanges: ctx.formData.has("makesChanges"),
		field: problem === "label" ? "label" : "name",
		message: ctx.intl.t(`admin.clients.scopes.errors.${problem}`),
	};
}

/** Everything the section shows. */
export function toClientScopes(
	ctx: AppContext,
	options: {
		scopes: SelectClientScope[];
		editable: boolean;
		refused: ClientScopesSection.Refused | null;
	},
): ClientScopesSection.Props {
	let t = ctx.intl.t;
	let field = (name: "name" | "label" | "description") => ({
		label: t(`admin.clients.scopes.create.${name}.label`),
		placeholder: t(`admin.clients.scopes.create.${name}.placeholder`),
		help: t(`admin.clients.scopes.create.${name}.help`),
	});

	return {
		editable: options.editable,
		refused: options.refused,
		textMaxLength: CLIENT_SCOPE_TEXT_MAX_LENGTH,
		scopes: options.scopes.map((scope) => ({
			id: scope.id,
			name: scope.name,
			label: scope.label,
			description: scope.description,
			makesChanges: scope.makes_changes === "true",
			confirmation: {
				title: t("admin.clients.scopes.remove.title", { name: scope.label }),
				description: t("admin.clients.scopes.remove.description"),
				confirm: t("admin.clients.scopes.remove.confirm"),
				cancel: t("admin.cancel"),
			},
		})),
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
}
