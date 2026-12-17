/**
 * GET/POST /admin/clients/:clientId — one relying party's registration, its secrets, and the
 * deletion its confirmation posts. A stored secret is listed only by how it ends; its full
 * value is in the response that creates it and nowhere else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import { redirect } from "@sdxc/http/response";
import { badRequest } from "@sdxc/http/response/json";
import { isFailure, unwrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { SelectClient } from "~/database/schema";
import type { ClientSecretsSection } from "~/resources/views/admin/client-secrets";

import defaultHandler from "~/app/http/controllers/default-handler";
import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import requireClientAbility from "~/app/http/middleware/require-client-ability";
import requireSecondStep from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { ClientIntentSchema } from "~/app/http/validators/admin";
import {
	toChrome,
	toClientDetail,
	toClientSecretRow,
	toDeleteClientCopy,
	toRevealChrome,
} from "~/app/http/view-models/admin";
import { secretRevealLabels } from "~/app/http/view-models/client-form";
import { typedValue } from "~/app/http/view-models/typed-value";
import { CLIENT_SECRET_NAME_MAX_LENGTH } from "~/app/models/client-secrets";
import abilities from "~/app/policies/abilities";
import { deleteClient } from "~/app/services/delete-client";
import { maxAgeInDays } from "~/app/services/sign-in-age";
import ClientDetailView from "~/resources/views/admin/client-detail";
import ClientSecretCreatedView from "~/resources/views/admin/client-secret-created";
import routes from "~/routes/web";

/**
 * Asks for the ability the posted intent needs: adding a secret is an edit, while revoking one
 * or deleting the client takes access away. Any other intent needs the stricter of the two.
 */
const requireIntentAbility: Middleware = (ctx, next) => {
	let { update, delete: remove } = abilities.admin.client;
	let ability = (ctx as AppContext).formData.get("intent") === "create-secret" ? update : remove;
	return requireClientAbility(ability)(ctx, next);
};

/**
 * Renders the client's page. A refused name for a new secret re-renders it at a 400 with the
 * dialog open again.
 */
async function clientPage(
	ctx: AppContext,
	client: SelectClient,
	refusedSecret: ClientSecretsSection.Refused | null = null,
): Promise<Response> {
	let [authorizedUsers, secrets] = await Promise.all([
		ctx.models.grants.countByClientId(client.id),
		ctx.models.clientSecrets.listByClient(client.id),
	]);
	let t = ctx.intl.t;

	let chrome = toChrome(ctx, {
		documentTitle: client.name,
		heading: client.name,
		description: client.description ?? undefined,
		section: "clients",
		parents: [{ label: t("admin.clients.title"), href: routes.admin.clients.index.href() }],
	});

	return await ctx.render(
		<ClientDetailView
			assets={ctx.assets}
			chrome={chrome}
			client={toClientDetail(client, ctx.locale)}
			authorizedUsers={new Intl.NumberFormat(ctx.locale).format(authorizedUsers)}
			editHref={routes.admin.clientEdit.index.href({ clientId: client.id })}
			actions={ctx.access.decide(abilities.admin.client, { client })}
			secrets={secrets.map((secret) => toClientSecretRow(ctx, secret))}
			intl={ctx.intl}
			secretNameMaxLength={CLIENT_SECRET_NAME_MAX_LENGTH}
			refusedSecret={refusedSecret}
			labels={{
				sections: {
					registration: t("admin.clients.sections.registration"),
					addresses: t("admin.clients.sections.addresses"),
					notifications: t("admin.clients.sections.notifications"),
				},
				id: t("admin.clients.detail.id"),
				redirectUri: t("admin.clients.form.redirectUri.label"),
				logoutUri: t("admin.clients.form.logoutUri.label"),
				backchannelLogoutUri: t("admin.clients.form.backchannelLogoutUri.label"),
				supportUri: t("admin.clients.form.supportUri.label"),
				resourceUri: t("admin.clients.form.resourceUri.label"),
				frontchannelLogoutUri: t("admin.clients.form.frontchannelLogoutUri.label"),
				secondFactor: {
					label: t("admin.clients.detail.secondFactor.label"),
					required: t("admin.clients.detail.secondFactor.required"),
					optional: t("admin.clients.detail.secondFactor.optional"),
				},
				signInMaxAge: {
					label: t("admin.clients.form.signInMaxAge.label"),
					value:
						client.sign_in_max_age === null
							? t("admin.clients.form.signInMaxAge.none")
							: t("admin.clients.signInMaxAge", { count: maxAgeInDays(client.sign_in_max_age) }),
				},
				sessionRequired: t("admin.clients.detail.sessionRequired"),
				notSet: t("admin.clients.detail.notSet"),
				authorizedUsers: t("admin.clients.detail.authorizedUsers"),
				createdAt: t("admin.clients.table.createdAt"),
				edit: t("admin.clients.actions.edit"),
				copy: {
					label: t("admin.clients.actions.copy"),
					copied: t("admin.clients.actions.copied"),
				},
				danger: {
					title: t("admin.danger"),
					action: t("admin.clients.delete.action"),
					description: t("admin.clients.delete.description"),
				},
				confirm: toDeleteClientCopy(ctx, client.name),
				secrets: {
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
				},
			}}
		/>,
		{ status: refusedSecret ? 400 : 200 },
	);
}

/**
 * Gives the route's client another secret and answers with its one-time reveal.
 *
 * @param name - What to call it, or `null` when the submitted name was refused.
 */
async function createSecret(ctx: AppContext, name: string | null): Promise<Response> {
	let clientId = ctx.params.clientId!;
	let client = await ctx.models.clients.find(clientId);
	if (!client) {
		ctx.log.note("admin.client.not_found");
		return defaultHandler(ctx);
	}

	if (name === null) {
		ctx.log.note("admin.client.secret_name_invalid");
		return await clientPage(ctx, client, {
			name: typedValue(ctx.formData, "name"),
			message: ctx.intl.t("admin.clients.secrets.create.error"),
		});
	}

	let created = unwrap(await ctx.models.clientSecrets.issue(clientId, name));
	ctx.log.note("admin.client.secret_created", { secret_id: created.id });

	return await ctx.render(
		<ClientSecretCreatedView
			assets={ctx.assets}
			chrome={toRevealChrome(ctx, client.name)}
			labels={secretRevealLabels(ctx, ctx.intl.t("admin.clients.secrets.created"))}
			clientId={clientId}
			secret={created.secret}
			detailHref={routes.admin.client.index.href({ clientId })}
		/>,
	);
}

export default createController(routes.admin.client, {
	middleware: [requireSubject, subjectAccess, requireAdminArea, requireSecondStep],
	actions: {
		/** GET /admin/clients/:clientId — renders the registration, its secrets and its consent count. */
		index: async (ctx) => {
			let clientId = ctx.params.clientId!;
			ctx.log.set({ client: { id: clientId } });

			let client = await ctx.models.clients.find(clientId);
			if (!client) {
				ctx.log.note("admin.client.not_found");
				return defaultHandler(ctx);
			}

			return await clientPage(ctx, client);
		},

		/**
		 * POST /admin/clients/:clientId — adds a secret and reveals it once, revokes one, or
		 * deletes this client and every consent for it. Grants go first, so a deletion
		 * interrupted halfway leaves every remaining grant pointing at a client that still exists.
		 */
		action: {
			middleware: [requireIntentAbility],
			/** Runs the intent once it validates. */
			handler: async (ctx) => {
				let clientId = ctx.params.clientId!;
				ctx.log.set({ client: { id: clientId } });

				let result = await validate(ctx.formData, ClientIntentSchema);
				if (isFailure(result)) {
					if (ctx.formData.get("intent") === "create-secret") return await createSecret(ctx, null);
					ctx.log.warn("admin.client.intent_invalid");
					return badRequest({ error: "invalid_intent" });
				}

				let intent = result.data;

				if (intent.intent === "create-secret") return await createSecret(ctx, intent.name);

				if (intent.intent === "revoke-secret") {
					let revoked = await ctx.models.clientSecrets.revoke(clientId, intent.secretId);
					ctx.log.note(
						revoked ? "admin.client.secret_revoked" : "admin.client.secret_not_revoked",
						{ secret_id: intent.secretId },
					);
					return redirect(routes.admin.client.index.href({ clientId }), {
						status: redirect.Status.SeeOther,
					});
				}

				await deleteClient(ctx.models, clientId);

				ctx.log.note("admin.client.deleted");

				return redirect(routes.admin.clients.index.href(), { status: redirect.Status.SeeOther });
			},
		},
	},
});
