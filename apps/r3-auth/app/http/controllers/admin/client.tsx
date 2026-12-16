/**
 * GET/POST /admin/clients/:clientId — one relying party's registration, and the deletion
 * its confirmation posts. The rendered shape omits the `secret` column, so a stored
 * secret stays readable only at the moment it is generated.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { badRequest } from "@sdxc/http/response/json";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import defaultHandler from "~/app/http/controllers/default-handler";
import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import requireClientAbility from "~/app/http/middleware/require-client-ability";
import requireSecondStep from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { ClientIntentSchema } from "~/app/http/validators/admin";
import { toChrome, toClientDetail, toDeleteClientCopy } from "~/app/http/view-models/admin";
import abilities from "~/app/policies/abilities";
import ClientDetailView from "~/resources/views/admin/client-detail";
import routes from "~/routes/web";

export default createController(routes.admin.client, {
	middleware: [requireSubject, subjectAccess, requireAdminArea, requireSecondStep],
	actions: {
		/** GET /admin/clients/:clientId — renders the registration and its consent count. */
		index: async (ctx) => {
			let clientId = ctx.params.clientId!;
			ctx.log.set({ client: { id: clientId } });

			let [client, authorizedUsers] = await Promise.all([
				ctx.models.clients.find(clientId),
				ctx.models.grants.countByClientId(clientId),
			]);

			if (!client) {
				ctx.log.note("admin.client.not_found");
				return defaultHandler(ctx);
			}

			let chrome = toChrome(ctx, {
				documentTitle: client.name,
				heading: client.name,
				description: client.description ?? undefined,
				section: "clients",
				parents: [
					{ label: ctx.intl.t("admin.clients.title"), href: routes.admin.clients.index.href() },
				],
			});

			return ctx.render(
				<ClientDetailView
					assets={ctx.assets}
					chrome={chrome}
					client={toClientDetail(client, ctx.locale)}
					authorizedUsers={new Intl.NumberFormat(ctx.locale).format(authorizedUsers)}
					editHref={routes.admin.clientEdit.index.href({ clientId })}
					actions={ctx.access.decide(abilities.admin.client, { client })}
					labels={{
						sections: {
							registration: ctx.intl.t("admin.clients.sections.registration"),
							addresses: ctx.intl.t("admin.clients.sections.addresses"),
							notifications: ctx.intl.t("admin.clients.sections.notifications"),
						},
						id: ctx.intl.t("admin.clients.detail.id"),
						secret: ctx.intl.t("admin.clients.detail.secret"),
						secretHidden: ctx.intl.t("admin.clients.detail.secretHidden"),
						redirectUri: ctx.intl.t("admin.clients.form.redirectUri.label"),
						logoutUri: ctx.intl.t("admin.clients.form.logoutUri.label"),
						backchannelLogoutUri: ctx.intl.t("admin.clients.form.backchannelLogoutUri.label"),
						frontchannelLogoutUri: ctx.intl.t("admin.clients.form.frontchannelLogoutUri.label"),
						secondFactor: {
							label: ctx.intl.t("admin.clients.detail.secondFactor.label"),
							required: ctx.intl.t("admin.clients.detail.secondFactor.required"),
							optional: ctx.intl.t("admin.clients.detail.secondFactor.optional"),
						},
						sessionRequired: ctx.intl.t("admin.clients.detail.sessionRequired"),
						notSet: ctx.intl.t("admin.clients.detail.notSet"),
						authorizedUsers: ctx.intl.t("admin.clients.detail.authorizedUsers"),
						createdAt: ctx.intl.t("admin.clients.table.createdAt"),
						edit: ctx.intl.t("admin.clients.actions.edit"),
						copy: {
							label: ctx.intl.t("admin.clients.actions.copy"),
							copied: ctx.intl.t("admin.clients.actions.copied"),
						},
						danger: {
							title: ctx.intl.t("admin.danger"),
							action: ctx.intl.t("admin.clients.delete.action"),
							description: ctx.intl.t("admin.clients.delete.description"),
						},
						confirm: toDeleteClientCopy(ctx, client.name),
					}}
				/>,
			);
		},

		/**
		 * POST /admin/clients/:clientId — deletes this client and every consent for it.
		 * Grants go first, so a deletion interrupted halfway leaves every remaining grant
		 * pointing at a client that still exists.
		 */
		action: {
			middleware: [requireClientAbility(abilities.admin.client.delete)],
			/** Deletes the client once the intent validates. */
			handler: async (ctx) => {
				let clientId = ctx.params.clientId!;
				ctx.log.set({ client: { id: clientId } });

				let result = await validate(ctx.formData, ClientIntentSchema);
				if (isFailure(result)) {
					ctx.log.warn("admin.client.intent_invalid");
					return badRequest({ error: "invalid_intent" });
				}

				await ctx.models.grants.deleteByClientId(clientId);
				await ctx.models.clients.delete(clientId);

				ctx.log.note("admin.client.deleted");

				return redirect(routes.admin.clients.index.href(), { status: redirect.Status.SeeOther });
			},
		},
	},
});
