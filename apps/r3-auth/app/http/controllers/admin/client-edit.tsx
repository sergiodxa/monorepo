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
import requireSubject from "~/app/http/middleware/require-subject";
import { UpdateClientSchema } from "~/app/http/validators/admin";
import { toChrome, toClientDetail } from "~/app/http/view-models/admin";
import { explainIssues, isTaken } from "~/app/http/view-models/form-issues";
import { submittedText } from "~/app/http/view-models/submitted";
import abilities from "~/app/policies/abilities";
import ClientEditView from "~/resources/views/admin/client-edit";
import routes from "~/routes/web";

/** The page's chrome, shared by the form, a failed submission and the secret reveal. */
function chrome(ctx: AppContext, clientName: string, clientId: string) {
	return toChrome(ctx, {
		documentTitle: ctx.intl.t("admin.clients.edit.documentTitle", { name: clientName }),
		heading: ctx.intl.t("admin.clients.edit.title"),
		section: "clients",
		breadcrumbs: [
			{ label: ctx.intl.t("admin.nav.items.dashboard"), href: routes.admin.dashboard.href() },
			{ label: ctx.intl.t("admin.clients.title"), href: routes.admin.clients.index.href() },
			{ label: clientName, href: routes.admin.client.index.href({ clientId }) },
		],
	});
}

/** Every string the edit page renders, resolved once per request. */
function labels(ctx: AppContext) {
	return {
		title: ctx.intl.t("admin.clients.edit.title"),
		description: ctx.intl.t("admin.clients.edit.description"),
		fields: {
			name: {
				label: ctx.intl.t("admin.clients.form.name.label"),
				placeholder: ctx.intl.t("admin.clients.form.name.placeholder"),
			},
			description: {
				label: ctx.intl.t("admin.clients.form.description.label"),
				placeholder: ctx.intl.t("admin.clients.form.description.placeholder"),
			},
			logoUrl: {
				label: ctx.intl.t("admin.clients.form.logoUrl.label"),
				placeholder: ctx.intl.t("admin.clients.form.logoUrl.placeholder"),
			},
			redirectUri: {
				label: ctx.intl.t("admin.clients.form.redirectUri.label"),
				placeholder: ctx.intl.t("admin.clients.form.redirectUri.placeholder"),
			},
			logoutUri: {
				label: ctx.intl.t("admin.clients.form.logoutUri.label"),
				placeholder: ctx.intl.t("admin.clients.form.logoutUri.placeholder"),
			},
			backchannelLogoutUri: {
				label: ctx.intl.t("admin.clients.form.backchannelLogoutUri.label"),
				placeholder: ctx.intl.t("admin.clients.form.backchannelLogoutUri.placeholder"),
			},
			frontchannelLogoutUri: {
				label: ctx.intl.t("admin.clients.form.frontchannelLogoutUri.label"),
				placeholder: ctx.intl.t("admin.clients.form.frontchannelLogoutUri.placeholder"),
			},
		},
		backchannelSessionRequired: ctx.intl.t(
			"admin.clients.form.backchannelLogoutSessionRequired.label",
		),
		frontchannelSessionRequired: ctx.intl.t(
			"admin.clients.form.frontchannelLogoutSessionRequired.label",
		),
		regenerateSecret: ctx.intl.t("admin.clients.actions.regenerateSecret"),
		submit: ctx.intl.t("admin.clients.form.submit"),
		cancel: ctx.intl.t("admin.clients.form.cancel"),
		invalid: ctx.intl.t("admin.clients.form.invalid"),
		secretRegenerated: ctx.intl.t("admin.clients.edit.secretRegenerated"),
		secretWarning: ctx.intl.t("admin.clients.create.secretWarning"),
		secret: ctx.intl.t("admin.clients.detail.secret"),
		view: ctx.intl.t("admin.clients.actions.view"),
		copy: ctx.intl.t("admin.clients.actions.copy"),
		copied: ctx.intl.t("admin.clients.actions.copied"),
	};
}

/** Fields a refused edit gives back as typed. */
const TEXT_FIELDS = [
	"name",
	"description",
	"logoUrl",
	"redirectUri",
	"logoutUri",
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

			let result = await validate(ctx.formData, UpdateClientSchema);
			if (isFailure(result)) {
				ctx.log.note("admin.client.update_invalid");
				return refuse(explain(ctx, result.error.issues));
			}

			let input = result.data;
			let edited = await ctx.models.clients.edit(clientId, {
				name: input.name,
				description: input.description,
				logo_url: input.logoUrl,
				redirect_uri: input.redirectUri,
				logout_uri: input.logoutUri,
				backchannel_logout_uri: input.backchannelLogoutUri,
				backchannel_logout_session_required: input.backchannelLogoutSessionRequired,
				frontchannel_logout_uri: input.frontchannelLogoutUri,
				frontchannel_logout_session_required: input.frontchannelLogoutSessionRequired,
				regenerateSecret: input.regenerateSecret,
			});

			if (isFailure(edited) && isTaken(edited.error, "redirect_uri")) {
				ctx.log.note("admin.client.redirect_uri_taken");
				return refuse([
					{
						message: ctx.intl.t("admin.clients.form.errors.redirectUriTaken"),
						path: ["redirectUri"],
					},
				]);
			}
			let updated = unwrap(edited);

			ctx.log.note("admin.client.updated", { secret_rotated: input.regenerateSecret });

			if (updated.newSecret) {
				return ctx.render(
					<ClientEditView
						assets={ctx.assets}
						chrome={chrome(ctx, updated.name, clientId)}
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
