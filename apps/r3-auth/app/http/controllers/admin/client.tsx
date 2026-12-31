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

import type { ClientIntent } from "~/app/http/validators/admin";
import type { ScopeProblem } from "~/app/http/view-models/client-scopes";
import type { AppContext } from "~/app/initializers/router";
import type { SelectClient } from "~/database/schema";
import type { ClientScopesSection } from "~/resources/views/admin/client-scopes";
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
import { refusedScope, toClientScopes } from "~/app/http/view-models/client-scopes";
import { typedValue } from "~/app/http/view-models/typed-value";
import { CLIENT_SECRET_NAME_MAX_LENGTH } from "~/app/models/client-secrets";
import abilities from "~/app/policies/abilities";
import { deleteClient } from "~/app/services/delete-client";
import { maxAgeInDays } from "~/app/services/sign-in-age";
import { AUTH_SERVER_CLIENT_ID } from "~/config/oidc";
import AdminLayout from "~/resources/layouts/admin";
import ClientDetailView from "~/resources/views/admin/client-detail";
import { RecordLinks } from "~/resources/views/admin/page-actions";
import SecretReveal from "~/resources/views/admin/secret-reveal";
import routes from "~/routes/web";

/** The intents that edit a client and take nothing away from it. */
const EDITS: readonly string[] = ["create-secret", "create-scope", "remove-scope"];

/**
 * Asks for the ability the posted intent needs: adding a secret and setting permissions are edits, while revoking one
 * or deleting the client takes access away. Any other intent needs the stricter of the two.
 */
const requireIntentAbility: Middleware = (ctx, next) => {
	let { update, delete: remove } = abilities.admin.client;
	let intent = (ctx as AppContext).formData.get("intent");
	let ability = typeof intent === "string" && EDITS.includes(intent) ? update : remove;
	return requireClientAbility(ability)(ctx, next);
};

/**
 * Renders the client's page. A refused secret or permission re-renders it at a 400 with its
 * dialog open again.
 */
async function clientPage(
	ctx: AppContext,
	client: SelectClient,
	refused: {
		secret?: ClientSecretsSection.Refused;
		scope?: ClientScopesSection.Refused;
	} = {},
): Promise<Response> {
	let [authorizedUsers, secrets, scopes] = await Promise.all([
		ctx.models.grants.countByClientId(client.id),
		ctx.models.clientSecrets.listByClient(client.id),
		ctx.models.clientScopes.listByClient(client.id),
	]);
	let t = ctx.intl.t;
	let actions = ctx.access.decide(abilities.admin.client, { client });

	let chrome = toChrome(ctx, {
		documentTitle: client.name,
		heading: client.name,
		description: client.description ?? undefined,
		section: "clients",
		parents: [{ label: t("admin.clients.title"), href: routes.admin.clients.index.href() }],
	});

	let links = [
		{
			label: t("admin.audit.title"),
			href: routes.admin.clientAudit.href({ clientId: client.id }),
		},
	];
	if (actions.update) {
		links.push({
			label: t("admin.clients.actions.edit"),
			href: routes.admin.clientEdit.index.href({ clientId: client.id }),
		});
	}

	return await ctx.render(
		<AdminLayout assets={ctx.assets} chrome={chrome} actions={<RecordLinks links={links} />}>
			<ClientDetailView
				client={toClientDetail(client, ctx.locale)}
				authorizedUsers={new Intl.NumberFormat(ctx.locale).format(authorizedUsers)}
				actions={actions}
				scopes={
					client.id === AUTH_SERVER_CLIENT_ID
						? null
						: toClientScopes(ctx, {
								scopes,
								editable: actions.update,
								refused: refused.scope ?? null,
							})
				}
				secrets={secrets.map((secret) => toClientSecretRow(ctx, secret))}
				intl={ctx.intl}
				secretNameMaxLength={CLIENT_SECRET_NAME_MAX_LENGTH}
				refusedSecret={refused.secret ?? null}
				labels={{
					sections: {
						registration: t("admin.clients.sections.registration"),
						addresses: t("admin.clients.sections.addresses"),
						notifications: t("admin.clients.sections.notifications"),
					},
					id: t("admin.clients.detail.id"),
					websiteUrl: t("admin.clients.form.websiteUrl.label"),
					redirectUri: t("admin.clients.form.redirectUri.label"),
					logoutUri: t("admin.clients.form.logoutUri.label"),
					backchannelLogoutUri: t("admin.clients.form.backchannelLogoutUri.label"),
					securityEventsUri: t("admin.clients.form.securityEventsUri.label"),
					defaultAddress: t("admin.clients.detail.defaultAddress"),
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
			/>
		</AdminLayout>,
		{ status: refused.secret || refused.scope ? 400 : 200 },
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
			secret: {
				name: typedValue(ctx.formData, "name"),
				message: ctx.intl.t("admin.clients.secrets.create.error"),
			},
		});
	}

	let created = unwrap(await ctx.models.clientSecrets.issue(clientId, name));
	ctx.log.note("admin.client.secret_created", { secret_id: created.id });
	ctx.audit.admin("client.secret_created", { clientId, details: { name } });

	return await ctx.render(
		<AdminLayout assets={ctx.assets} chrome={toRevealChrome(ctx, client.name)}>
			<SecretReveal
				labels={secretRevealLabels(ctx, ctx.intl.t("admin.clients.secrets.created"))}
				clientId={clientId}
				secret={created.secret}
				href={routes.admin.client.index.href({ clientId })}
			/>
		</AdminLayout>,
	);
}

/**
 * Adds a permission the route's client offers. Its name has to be new to that client,
 * since the name is all the app reads.
 *
 * @param scope - The permission, or what was wrong with the one submitted.
 */
async function createScope(
	ctx: AppContext,
	scope: Extract<ClientIntent, { intent: "create-scope" }> | { problem: ScopeProblem },
): Promise<Response> {
	let clientId = ctx.params.clientId!;
	let client = await ctx.models.clients.find(clientId);
	if (!client) {
		ctx.log.note("admin.client.not_found");
		return defaultHandler(ctx);
	}

	let refuse = async (problem: ScopeProblem) => {
		ctx.log.note("admin.client.scope_refused", { problem });
		return await clientPage(ctx, client, { scope: refusedScope(ctx, problem) });
	};
	if ("problem" in scope) return await refuse(scope.problem);

	let taken = await ctx.models.clientScopes.findBy({ client_id: clientId, name: scope.name });
	if (taken) return await refuse("taken");

	unwrap(
		await ctx.models.clientScopes.create({
			client_id: clientId,
			name: scope.name,
			label: scope.label,
			description: scope.description,
			makes_changes: scope.makesChanges,
		}),
	);
	ctx.log.note("admin.client.scope_created", { scope: scope.name });
	ctx.audit.admin("client.scope_created", { clientId, details: { scope: scope.name } });
	return backToClient(clientId);
}

/** Sends the browser back to the client's page, so a refresh re-runs the GET. */
function backToClient(clientId: string): Response {
	return redirect(routes.admin.client.index.href({ clientId }), {
		status: redirect.Status.SeeOther,
	});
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
		 * POST /admin/clients/:clientId — adds a secret and reveals it once, revokes one, adds or
		 * removes a permission, or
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
					let refused = ctx.formData.get("intent");
					if (refused === "create-secret") return await createSecret(ctx, null);
					if (refused === "create-scope") {
						let named = result.error.issues.some((issue) => issue.path?.includes("name"));
						return await createScope(ctx, { problem: named ? "name" : "label" });
					}
					ctx.log.warn("admin.client.intent_invalid");
					return badRequest({ error: "invalid_intent" });
				}

				let intent = result.data;

				if (intent.intent === "create-secret") return await createSecret(ctx, intent.name);

				if (intent.intent === "create-scope") return await createScope(ctx, intent);

				if (intent.intent === "remove-scope") {
					let scope = await ctx.models.clientScopes.find(intent.scopeId);
					let removed = await ctx.models.clientScopes.remove(clientId, intent.scopeId);
					if (removed) {
						ctx.audit.admin("client.scope_removed", {
							clientId,
							details: { scope: scope?.name },
						});
					}
					ctx.log.note(removed ? "admin.client.scope_removed" : "admin.client.scope_not_found");
					return backToClient(clientId);
				}

				if (intent.intent === "revoke-secret") {
					let secret = await ctx.models.clientSecrets.find(intent.secretId);
					let revoked = await ctx.models.clientSecrets.revoke(clientId, intent.secretId);
					if (revoked) {
						ctx.audit.admin("client.secret_revoked", {
							clientId,
							details: { name: secret?.name },
						});
					}
					ctx.log.note(
						revoked ? "admin.client.secret_revoked" : "admin.client.secret_not_revoked",
						{ secret_id: intent.secretId },
					);
					return backToClient(clientId);
				}

				let deleted = await deleteClient(ctx.models, clientId);
				if (deleted)
					ctx.audit.admin("client.deleted", { clientId, details: { name: deleted.name } });

				ctx.log.note("admin.client.deleted");

				return redirect(routes.admin.clients.index.href(), { status: redirect.Status.SeeOther });
			},
		},
	},
});
