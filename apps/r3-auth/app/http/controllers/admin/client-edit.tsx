/**
 * GET/POST /admin/clients/:clientId/edit — updates a relying party's registration,
 * including both logout channels and their `session_required` flags.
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
import type { ClientEdit } from "~/app/models/clients";
import type { PictureProblem } from "~/app/services/picture-image";

import defaultHandler from "~/app/http/controllers/default-handler";
import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import requireClientAbility from "~/app/http/middleware/require-client-ability";
import requireSecondStep from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { UpdateClientSchema } from "~/app/http/validators/admin";
import { LOGO_FIELD, submittedLogo } from "~/app/http/validators/picture";
import { toChrome, toClientDetail } from "~/app/http/view-models/admin";
import { submittedMaxAge, clientFormLabels } from "~/app/http/view-models/client-form";
import { explainIssues } from "~/app/http/view-models/form-issues";
import { logoField, refusedLogoField } from "~/app/http/view-models/logo-field";
import { submittedList, submittedText } from "~/app/http/view-models/submitted";
import { deleteLogo, storeLogo } from "~/app/models/logos";
import abilities from "~/app/policies/abilities";
import { changedFields } from "~/app/services/changed-fields";
import { readLogoChange } from "~/app/services/client-logo";
import { forgetLogo } from "~/app/services/image-cache";
import AdminLayout from "~/resources/layouts/admin";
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
		...clientFormLabels(ctx),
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
			securityEventsUri: {
				label: t("admin.clients.form.securityEventsUri.label"),
				placeholder: t("admin.clients.form.securityEventsUri.placeholder"),
				help: t("admin.clients.form.securityEventsUri.help"),
			},
			frontchannelSessionRequired: t("admin.clients.form.frontchannelLogoutSessionRequired.label"),
		},
		support: {
			title: t("admin.clients.sections.support"),
			description: t("admin.clients.form.support"),
			supportUri: {
				label: t("admin.clients.form.supportUri.label"),
				placeholder: t("admin.clients.form.supportUri.placeholder"),
				help: t("admin.clients.form.supportUri.help"),
			},
		},
		agents: {
			title: t("admin.clients.sections.agents"),
			description: t("admin.clients.form.agents"),
			resourceUri: {
				label: t("admin.clients.form.resourceUri.label"),
				placeholder: t("admin.clients.form.resourceUri.placeholder"),
				help: t("admin.clients.form.resourceUri.help"),
			},
		},
	};
}

/** Fields a refused edit gives back as typed. */
const TEXT_FIELDS = [
	"name",
	"description",
	"websiteUrl",
	"logoUrl",
	"securityEventsUri",
	"backchannelLogoutUri",
	"frontchannelLogoutUri",
	"supportUri",
	"resourceUri",
] as const;

/** Words a refused submission for the fields it names. */
function explain(ctx: AppContext, issues: ValidationError["issues"]) {
	return explainIssues(
		issues,
		{
			name: ctx.intl.t("admin.clients.form.errors.name"),
			description: ctx.intl.t("admin.clients.form.errors.description"),
			websiteUrl: ctx.intl.t("admin.clients.form.errors.websiteUrl"),
			logoUrl: ctx.intl.t("admin.clients.form.errors.logoUrl"),
			redirectUri: ctx.intl.t("admin.clients.form.errors.redirectUri"),
			logoutUri: ctx.intl.t("admin.clients.form.errors.logoutUri"),
			securityEventsUri: ctx.intl.t("admin.clients.form.errors.securityEventsUri"),
			backchannelLogoutUri: ctx.intl.t("admin.clients.form.errors.backchannelLogoutUri"),
			frontchannelLogoutUri: ctx.intl.t("admin.clients.form.errors.frontchannelLogoutUri"),
			supportUri: ctx.intl.t("admin.clients.form.errors.supportUri"),
			resourceUri: ctx.intl.t("admin.clients.form.errors.resourceUri"),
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
				<AdminLayout assets={ctx.assets} chrome={chrome(ctx, client.name, clientId)}>
					<ClientEditView
						labels={labels(ctx)}
						client={toClientDetail(client, ctx.locale)}
						logo={logoField(ctx, { name: client.name, client })}
						detailHref={routes.admin.client.index.href({ clientId })}
					/>
				</AdminLayout>,
			);
		},

		/** POST /admin/clients/:clientId/edit — persists the edit and returns to the detail page. */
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

			let logo = submittedLogo(ctx.formData);

			/**
			 * Answers with the form as it was typed and what to fix. What was typed is lost with a
			 * file too large to read, so that form shows the stored client again.
			 */
			let refuse = (issues: Form.Issue[], problem: PictureProblem | null = null) =>
				ctx.render(
					<AdminLayout assets={ctx.assets} chrome={chrome(ctx, existing.name, clientId)}>
						<ClientEditView
							labels={labels(ctx)}
							client={{
								...toClientDetail(existing, ctx.locale),
								...(logo.type !== "oversized" && {
									...submittedText(ctx.formData, TEXT_FIELDS),
									...addresses,
									secondFactorRequired: ctx.formData.has("secondFactorRequired"),
									signInMaxAge: submittedMaxAge(ctx.formData),
									backchannelLogoutSessionRequired: ctx.formData.has(
										"backchannelLogoutSessionRequired",
									),
									frontchannelLogoutSessionRequired: ctx.formData.has(
										"frontchannelLogoutSessionRequired",
									),
								}),
							}}
							logo={refusedLogoField(ctx, { name: existing.name, client: existing }, problem)}
							detailHref={routes.admin.client.index.href({ clientId })}
							issues={issues}
						/>
					</AdminLayout>,
					{ status: 400 },
				);

			/** Answers with what is wrong with the logo, said beside it. */
			let refuseLogo = (problem: PictureProblem) => {
				ctx.log.note("admin.client.logo_refused", { problem });
				let message = ctx.intl.t(`admin.clients.form.logo.errors.${problem}`);
				return refuse([{ message, path: [LOGO_FIELD] }], problem);
			};

			if (logo.type === "oversized") return refuseLogo("size");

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

			let sharesResource =
				input.resourceUri !== null &&
				(await ctx.models.clients.findBy({ resource_uri: input.resourceUri }));
			if (sharesResource && sharesResource.id !== clientId) {
				ctx.log.note("admin.client.resource_uri_taken");
				let message = ctx.intl.t("admin.clients.form.errors.resourceUriTaken");
				return refuse([{ message, path: ["resourceUri"] }]);
			}

			let change = await readLogoChange(ctx, logo, input.logoUrl ?? null, existing);
			if (isFailure(change)) return refuseLogo(change.error.problem);
			let { columns, upload } = change.data;
			if (upload) await storeLogo(clientId, upload);

			let [redirectUri = "", ...additionalRedirectUris] = input.redirectUri;
			let [logoutUri = "", ...additionalLogoutUris] = input.logoutUri;
			let changes: ClientEdit = {
				name: input.name,
				description: input.description,
				website_url: input.websiteUrl,
				...columns,
				redirect_uri: redirectUri,
				logout_uri: logoutUri,
				additional_redirect_uris: additionalRedirectUris,
				additional_logout_uris: additionalLogoutUris,
				second_factor_required: input.secondFactorRequired,
				sign_in_max_age: input.signInMaxAge,
				security_events_uri: input.securityEventsUri,
				backchannel_logout_uri: input.backchannelLogoutUri,
				backchannel_logout_session_required: input.backchannelLogoutSessionRequired,
				frontchannel_logout_uri: input.frontchannelLogoutUri,
				frontchannel_logout_session_required: input.frontchannelLogoutSessionRequired,
				support_uri: input.supportUri,
				resource_uri: input.resourceUri,
			};
			unwrap(await ctx.models.clients.edit(clientId, changes));
			if (existing.logo_uploaded_at !== null && columns.logo_uploaded_at === null) {
				await deleteLogo(clientId);
			}
			await forgetLogo(clientId);

			ctx.log.note("admin.client.updated");
			let fields = changedFields(existing, changes);
			if (fields.length > 0) ctx.audit.admin("client.updated", { clientId, details: { fields } });

			return redirect(routes.admin.client.index.href({ clientId }), {
				status: redirect.Status.SeeOther,
			});
		},
	},
});
