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
import requireSubject from "~/app/http/middleware/require-subject";
import { CreateClientSchema } from "~/app/http/validators/admin";
import { toChrome } from "~/app/http/view-models/admin";
import { explainIssues, isTaken } from "~/app/http/view-models/form-issues";
import { submittedText } from "~/app/http/view-models/submitted";
import ClientNewView from "~/resources/views/admin/client-new";
import routes from "~/routes/web";

/** The page's chrome, shared by the form, the failed submission and the reveal. */
function chrome(ctx: AppContext) {
	return toChrome(ctx, {
		documentTitle: ctx.intl.t("admin.clients.create.documentTitle"),
		heading: ctx.intl.t("admin.clients.create.title"),
		section: "clients",
		breadcrumbs: [
			{ label: ctx.intl.t("admin.nav.items.dashboard"), href: routes.admin.dashboard.href() },
			{ label: ctx.intl.t("admin.clients.title"), href: routes.admin.clients.index.href() },
		],
	});
}

/** Every string the create page renders, resolved once per request. */
function labels(ctx: AppContext) {
	return {
		title: ctx.intl.t("admin.clients.create.title"),
		description: ctx.intl.t("admin.clients.create.description"),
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
		},
		submit: ctx.intl.t("admin.clients.form.submit"),
		cancel: ctx.intl.t("admin.clients.form.cancel"),
		cancelHref: routes.admin.clients.index.href(),
		invalid: ctx.intl.t("admin.clients.form.invalid"),
		success: ctx.intl.t("admin.clients.create.success"),
		secretWarning: ctx.intl.t("admin.clients.create.secretWarning"),
		detail: {
			id: ctx.intl.t("admin.clients.detail.id"),
			secret: ctx.intl.t("admin.clients.detail.secret"),
			redirectUri: ctx.intl.t("admin.clients.detail.redirectUri"),
			logoutUri: ctx.intl.t("admin.clients.detail.logoutUri"),
		},
		view: ctx.intl.t("admin.clients.actions.view"),
		copy: ctx.intl.t("admin.clients.actions.copy"),
		copied: ctx.intl.t("admin.clients.actions.copied"),
	};
}

/** Fields a refused registration gives back as typed. */
const TEXT_FIELDS = ["name", "description", "logoUrl", "redirectUri", "logoutUri"] as const;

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
	middleware: [requireSubject, subjectAccess, requireAdminArea],
	actions: {
		/** GET /admin/clients/new — renders the empty registration form. */
		index() {
			let ctx = getContext();
			return ctx.render(
				<ClientNewView assets={ctx.assets} chrome={chrome(ctx)} labels={labels(ctx)} />,
			);
		},

		/**
		 * POST /admin/clients/new — registers the client and renders its secret once.
		 *
		 * A validation failure re-renders the form with the issues addressed per field, so
		 * nothing the administrator typed is lost.
		 */
		action: async (ctx) => {
			/** Answers with the form as it was typed and what to fix. */
			let refuse = (issues: Form.Issue[]) =>
				ctx.render(
					<ClientNewView
						assets={ctx.assets}
						chrome={chrome(ctx)}
						labels={labels(ctx)}
						issues={issues}
						values={submittedText(ctx.formData, TEXT_FIELDS)}
					/>,
					{ status: 400 },
				);

			let result = await validate(ctx.formData, CreateClientSchema);
			if (isFailure(result)) {
				ctx.log.note("admin.client.create_invalid");
				return refuse(explain(ctx, result.error.issues));
			}

			let input = result.data;
			let created = await ctx.models.clients.create({
				name: input.name,
				description: input.description,
				logo_url: input.logoUrl,
				redirect_uri: input.redirectUri,
				logout_uri: input.logoutUri,
			});

			if (isFailure(created) && isTaken(created.error, "redirect_uri")) {
				ctx.log.note("admin.client.redirect_uri_taken");
				return refuse([
					{
						message: ctx.intl.t("admin.clients.form.errors.redirectUriTaken"),
						path: ["redirectUri"],
					},
				]);
			}
			let client = unwrap(created);

			ctx.log.set({ client: { id: client.id } });
			ctx.log.note("admin.client.created");

			return ctx.render(
				<ClientNewView
					assets={ctx.assets}
					chrome={chrome(ctx)}
					labels={labels(ctx)}
					created={{
						id: client.id,
						name: client.name,
						secret: client.secret,
						redirectUri: client.redirect_uri,
						logoutUri: client.logout_uri,
						href: routes.admin.client.index.href({ clientId: client.id }),
					}}
				/>,
			);
		},
	},
});
