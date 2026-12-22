/**
 * GET/POST /admin/clients/new — registers a relying party and reveals its generated
 * secret exactly once. The success state renders that secret inline, because it exists
 * nowhere a later page can read it back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Form } from "@sdxc/ui";
import type { ValidationError } from "@sdxc/validate";

import { isFailure, unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";
import { validate } from "@sdxc/validate";
import { getContext } from "remix/middleware/async-context";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { PictureProblem } from "~/app/services/picture-image";

import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import requireSecondStep from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { CreateClientSchema } from "~/app/http/validators/admin";
import { LOGO_FIELD, submittedLogo } from "~/app/http/validators/picture";
import { toChrome, toRevealChrome } from "~/app/http/view-models/admin";
import {
	submittedMaxAge,
	clientFormLabels,
	secretRevealLabels,
} from "~/app/http/view-models/client-form";
import { explainIssues } from "~/app/http/view-models/form-issues";
import { logoField, refusedLogoField } from "~/app/http/view-models/logo-field";
import { submittedList, submittedText } from "~/app/http/view-models/submitted";
import { deleteLogo, storeLogo } from "~/app/models/logos";
import { readLogoChange } from "~/app/services/client-logo";
import ClientNewView from "~/resources/views/admin/client-new";
import routes from "~/routes/web";

/** Where leaving the form goes, and what its trail links back to. */
const LIST_HREF = routes.admin.clients.index.href();

/** The page's chrome, shared by the form and the failed submission. */
function chrome(ctx: AppContext) {
	return toChrome(ctx, {
		documentTitle: ctx.intl.t("admin.clients.create.documentTitle"),
		heading: ctx.intl.t("admin.clients.create.title"),
		description: ctx.intl.t("admin.clients.create.description"),
		section: "clients",
		parents: [{ label: ctx.intl.t("admin.clients.title"), href: LIST_HREF }],
	});
}

/** Every string the create page renders, resolved once per request. */
function labels(ctx: AppContext) {
	return {
		...clientFormLabels(ctx),
		reveal: secretRevealLabels(ctx, ctx.intl.t("admin.clients.create.success")),
	};
}

/** Fields a refused registration gives back as typed. */
const TEXT_FIELDS = ["name", "description", "websiteUrl", "logoUrl"] as const;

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
		},
		ctx.intl.t("admin.clients.form.invalid"),
	);
}

export default createController(routes.admin.clientNew, {
	middleware: [requireSubject, subjectAccess, requireAdminArea, requireSecondStep],
	actions: {
		/** GET /admin/clients/new — renders the empty registration form. */
		index() {
			let ctx = getContext();
			return ctx.render(
				<ClientNewView
					assets={ctx.assets}
					chrome={chrome(ctx)}
					labels={labels(ctx)}
					cancelHref={LIST_HREF}
					logo={logoField(ctx, { name: "" })}
				/>,
			);
		},

		/**
		 * POST /admin/clients/new — registers the client and renders its secret once. The logo is
		 * stored first, so nothing can fail between creating the secret and showing it. A refused
		 * form comes back as it was typed, with each issue on its field.
		 */
		action: async (ctx) => {
			let addresses = {
				redirectUris: submittedList(ctx.formData, "redirectUri"),
				logoutUris: submittedList(ctx.formData, "logoutUri"),
			};

			let logo = submittedLogo(ctx.formData);
			let typed = submittedText(ctx.formData, TEXT_FIELDS);

			/** Answers with the form as it was typed and what to fix. */
			let refuse = (issues: Form.Issue[], problem: PictureProblem | null = null) =>
				ctx.render(
					<ClientNewView
						assets={ctx.assets}
						chrome={chrome(ctx)}
						labels={labels(ctx)}
						cancelHref={LIST_HREF}
						logo={refusedLogoField(ctx, { name: typed.name }, problem)}
						issues={issues}
						values={{
							...typed,
							...addresses,
							secondFactorRequired: ctx.formData.has("secondFactorRequired"),
							signInMaxAge: submittedMaxAge(ctx.formData),
						}}
					/>,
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
				CreateClientSchema,
			);
			if (isFailure(result)) {
				ctx.log.note("admin.client.create_invalid");
				return refuse(explain(ctx, result.error.issues));
			}

			let input = result.data;
			let taken = await ctx.models.clients.takenRedirectUris(input.redirectUri);
			if (taken.length > 0) {
				ctx.log.note("admin.client.redirect_uri_taken");
				return refuse(
					taken.map((uri) => ({
						message: ctx.intl.t("admin.clients.form.errors.redirectUriTaken"),
						path: ["redirectUri", input.redirectUri.indexOf(uri)],
					})),
				);
			}

			let change = await readLogoChange(ctx, logo, input.logoUrl ?? null);
			if (isFailure(change)) return refuseLogo(change.error.problem);
			let { columns, upload } = change.data;
			let clientId = generateUUID();
			if (upload) await storeLogo(clientId, upload);

			let [redirectUri = "", ...additionalRedirectUris] = input.redirectUri;
			let [logoutUri = "", ...additionalLogoutUris] = input.logoutUri;
			let created = await ctx.models.clients.create({
				id: clientId,
				name: input.name,
				description: input.description,
				website_url: input.websiteUrl,
				...columns,
				redirect_uri: redirectUri,
				logout_uri: logoutUri,
				additional_redirect_uris: additionalRedirectUris,
				additional_logout_uris: additionalLogoutUris,
				second_factor_required: input.secondFactorRequired ? "true" : "false",
				sign_in_max_age: input.signInMaxAge,
			});

			if (isFailure(created) && upload) await deleteLogo(clientId);
			let client = unwrap(created);

			ctx.log.set({ client: { id: client.id } });
			ctx.log.note("admin.client.created");
			ctx.audit.admin("client.created", { clientId: client.id });

			return ctx.render(
				<ClientNewView
					assets={ctx.assets}
					chrome={toRevealChrome(ctx, client.name)}
					labels={labels(ctx)}
					cancelHref={LIST_HREF}
					logo={logoField(ctx, { name: client.name, client })}
					created={{
						id: client.id,
						secret: client.secret,
						href: routes.admin.client.index.href({ clientId: client.id }),
					}}
				/>,
			);
		},
	},
});
