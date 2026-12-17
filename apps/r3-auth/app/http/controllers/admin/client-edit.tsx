/**
 * GET/POST /admin/clients/:clientId/edit — updates a relying party's registration,
 * including both logout channels and their `session_required` flags, and rotates the
 * secret on request.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Form } from "@sdxc/ui";
import type { ValidationError } from "@sdxc/validate";

import { redirect } from "@sdxc/http/response";
import { isFailure, unwrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import defaultHandler from "~/app/http/controllers/default-handler";
import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import requireClientAbility from "~/app/http/middleware/require-client-ability";
import requireSecondStep from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { UpdateClientSchema } from "~/app/http/validators/admin";
import { toChrome, toClientDetail, toRevealChrome } from "~/app/http/view-models/admin";
import { clientFormLabels } from "~/app/http/view-models/client-form";
import { explainIssues } from "~/app/http/view-models/form-issues";
import { submittedList, submittedText } from "~/app/http/view-models/submitted";
import abilities from "~/app/policies/abilities";
import ClientEditView from "~/resources/views/admin/client-edit";
import routes from "~/routes/web";

/** The page's chrome, shared by the form and a failed submission. */
function chrome(ctx: AppContext, clientName: string, clientId: string) {
	return toChrome(ctx, {
		documentTitle: ctx.intl.t("admin.clients.edit.documentTitle", { name: clientName }),
		heading: ctx.intl.t("admin.clients.edit.title"),
		section: "clients",
		parents: [
			{ label: ctx.intl.t("admin.clients.title"), href: routes.admin.clients.index.href() },
			{ label: clientName, href: routes.admin.client.index.href({ clientId }) },
		],
	});
}

/** Every string the edit page renders, resolved once per request. */
function labels(ctx: AppContext) {
	let t = ctx.intl.t;

	return {
		...clientFormLabels(ctx, t("admin.clients.edit.secretRegenerated")),
		notifications: {
			title: t("admin.clients.sections.notifications"),
			description: t("admin.clients.form.notifications"),
			backchannelLogoutUri: {
				label: t("admin.clients.form.backchannelLogoutUri.label"),
				placeholder: t("admin.clients.form.backchannelLogoutUri.placeholder"),
				help: t("admin.clients.form.backchannelLogoutUri.help"),
			},
			backchannelSessionRequired: t("admin.clients.form.backchannelLogoutSessionRequired.label"),
			frontchannelLogoutUri: {
				label: t("admin.clients.form.frontchannelLogoutUri.label"),
				placeholder: t("admin.clients.form.frontchannelLogoutUri.placeholder"),
				help: t("admin.clients.form.frontchannelLogoutUri.help"),
			},
			frontchannelSessionRequired: t("admin.clients.form.frontchannelLogoutSessionRequired.label"),
		},
		secret: {
			title: t("admin.clients.detail.secret"),
			description: t("admin.clients.form.regenerateSecret.help"),
			regenerate: t("admin.clients.form.regenerateSecret.label"),
		},
	};
}

/** Fields a refused edit gives back as typed. */
const TEXT_FIELDS = [
	"name",
	"description",
	"logoUrl",
	"backchannelLogoutUri",
	"frontchannelLogoutUri",
] as const;

/** Words a refused submission for the fields it names. */
function explain(ctx: AppContext, issues: ValidationError["issues"]) {
	return explainIssues(
		issues,
		{
			name: ctx.intl.t("admin.clients.form.errors.name"),
			description: ctx.intl.t("admin.clients.form.errors.description"),
			logoUrl: ctx.intl.t("admin.clients.form.errors.logoUrl"),
			redirectUri: ctx.intl.t("admin.clients.form.errors.redirectUri"),
			logoutUri: ctx.intl.t("admin.clients.form.errors.logoutUri"),
			backchannelLogoutUri: ctx.intl.t("admin.clients.form.errors.backchannelLogoutUri"),
			frontchannelLogoutUri: ctx.intl.t("admin.clients.form.errors.frontchannelLogoutUri"),
		},
		ctx.intl.t("admin.clients.form.invalid"),
	);
}

export default createController(routes.admin.clientEdit, {
	middleware: [
		requireSubject,
		subjectAccess,
		requireAdminArea,
		requireSecondStep,
		requireClientAbility(abilities.admin.client.update),
	],
	actions: {
		/** GET /admin/clients/:clientId/edit — renders the form filled from the stored row. */
		index: async (ctx) => {
			let clientId = ctx.params.clientId!;
			ctx.log.set({ client: { id: clientId } });

			let client = await ctx.models.clients.find(clientId);
			if (!client) {
				ctx.log.note("admin.client.not_found");
				return defaultHandler(ctx);
			}

			return ctx.render(
				<ClientEditView
					assets={ctx.assets}
					chrome={chrome(ctx, client.name, clientId)}
					labels={labels(ctx)}
					client={toClientDetail(client, ctx.locale)}
					detailHref={routes.admin.client.index.href({ clientId })}
				/>,
			);
		},

		/**
		 * POST /admin/clients/:clientId/edit — persists the edit, then either reveals a
		 * rotated secret or returns to the detail page.
		 */
		action: async (ctx) => {
			let clientId = ctx.params.clientId!;
			ctx.log.set({ client: { id: clientId } });

			let existing = await ctx.models.clients.find(clientId);
			if (!existing) {
				ctx.log.note("admin.client.not_found");
				return defaultHandler(ctx);
			}

			let addresses = {
				redirectUris: submittedList(ctx.formData, "redirectUri"),
				logoutUris: submittedList(ctx.formData, "logoutUri"),
			};

			/** Answers with the form as it was typed and what to fix. */
			let refuse = (issues: Form.Issue[]) =>
				ctx.render(
					<ClientEditView
						assets={ctx.assets}
						chrome={chrome(ctx, existing.name, clientId)}
						labels={labels(ctx)}
						client={{
							...toClientDetail(existing, ctx.locale),
							...submittedText(ctx.formData, TEXT_FIELDS),
							...addresses,
							secondFactorRequired: ctx.formData.has("secondFactorRequired"),
							backchannelLogoutSessionRequired: ctx.formData.has(
								"backchannelLogoutSessionRequired",
							),
							frontchannelLogoutSessionRequired: ctx.formData.has(
								"frontchannelLogoutSessionRequired",
							),
						}}
						regenerateSecret={ctx.formData.has("regenerateSecret")}
						detailHref={routes.admin.client.index.href({ clientId })}
						issues={issues}
					/>,
					{ status: 400 },
				);

			let result = await validate(
				{
					...Object.fromEntries(ctx.formData),
					redirectUri: addresses.redirectUris,
					logoutUri: addresses.logoutUris,
				},
				UpdateClientSchema,
			);
			if (isFailure(result)) {
				ctx.log.note("admin.client.update_invalid");
				return refuse(explain(ctx, result.error.issues));
			}

			let input = result.data;
			let taken = await ctx.models.clients.takenRedirectUris(input.redirectUri, clientId);
			if (taken.length > 0) {
				ctx.log.note("admin.client.redirect_uri_taken");
				return refuse(
					taken.map((uri) => ({
						message: ctx.intl.t("admin.clients.form.errors.redirectUriTaken"),
						path: ["redirectUri", input.redirectUri.indexOf(uri)],
					})),
				);
			}

			let [redirectUri = "", ...additionalRedirectUris] = input.redirectUri;
			let [logoutUri = "", ...additionalLogoutUris] = input.logoutUri;
			let edited = await ctx.models.clients.edit(clientId, {
				name: input.name,
				description: input.description,
				logo_url: input.logoUrl,
				redirect_uri: redirectUri,
				logout_uri: logoutUri,
				additional_redirect_uris: additionalRedirectUris,
				additional_logout_uris: additionalLogoutUris,
				second_factor_required: input.secondFactorRequired,
				backchannel_logout_uri: input.backchannelLogoutUri,
				backchannel_logout_session_required: input.backchannelLogoutSessionRequired,
				frontchannel_logout_uri: input.frontchannelLogoutUri,
				frontchannel_logout_session_required: input.frontchannelLogoutSessionRequired,
				regenerateSecret: input.regenerateSecret,
			});

			let updated = unwrap(edited);

			ctx.log.note("admin.client.updated", { secret_rotated: input.regenerateSecret });

			if (updated.newSecret) {
				return ctx.render(
					<ClientEditView
						assets={ctx.assets}
						chrome={toRevealChrome(ctx, updated.name)}
						labels={labels(ctx)}
						client={toClientDetail(updated, ctx.locale)}
						detailHref={routes.admin.client.index.href({ clientId })}
						newSecret={updated.newSecret}
					/>,
				);
			}

			return redirect(routes.admin.client.index.href({ clientId }), {
				status: redirect.Status.SeeOther,
			});
		},
	},
});
