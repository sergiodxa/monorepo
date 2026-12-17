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
import { validate } from "@sdxc/validate";
import { getContext } from "remix/middleware/async-context";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import requireSecondStep from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { CreateClientSchema } from "~/app/http/validators/admin";
import { toChrome, toRevealChrome } from "~/app/http/view-models/admin";
import { clientFormLabels, secretRevealLabels } from "~/app/http/view-models/client-form";
import { explainIssues } from "~/app/http/view-models/form-issues";
import { submittedList, submittedText } from "~/app/http/view-models/submitted";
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
const TEXT_FIELDS = ["name", "description", "logoUrl"] as const;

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
				/>,
			);
		},

		/**
		 * POST /admin/clients/new — registers the client and renders its secret once.
		 *
		 * A validation failure re-renders the form with the issues addressed per field, so
		 * nothing the administrator typed is lost.
		 */
		action: async (ctx) => {
			let addresses = {
				redirectUris: submittedList(ctx.formData, "redirectUri"),
				logoutUris: submittedList(ctx.formData, "logoutUri"),
			};

			/** Answers with the form as it was typed and what to fix. */
			let refuse = (issues: Form.Issue[]) =>
				ctx.render(
					<ClientNewView
						assets={ctx.assets}
						chrome={chrome(ctx)}
						labels={labels(ctx)}
						cancelHref={LIST_HREF}
						issues={issues}
						values={{
							...submittedText(ctx.formData, TEXT_FIELDS),
							...addresses,
							secondFactorRequired: ctx.formData.has("secondFactorRequired"),
						}}
					/>,
					{ status: 400 },
				);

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

			let [redirectUri = "", ...additionalRedirectUris] = input.redirectUri;
			let [logoutUri = "", ...additionalLogoutUris] = input.logoutUri;
			let created = await ctx.models.clients.create({
				name: input.name,
				description: input.description,
				logo_url: input.logoUrl,
				redirect_uri: redirectUri,
				logout_uri: logoutUri,
				additional_redirect_uris: additionalRedirectUris,
				additional_logout_uris: additionalLogoutUris,
				second_factor_required: input.secondFactorRequired ? "true" : "false",
			});

			let client = unwrap(created);

			ctx.log.set({ client: { id: client.id } });
			ctx.log.note("admin.client.created");

			return ctx.render(
				<ClientNewView
					assets={ctx.assets}
					chrome={toRevealChrome(ctx, client.name)}
					labels={labels(ctx)}
					cancelHref={LIST_HREF}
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
