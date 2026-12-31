/**
 * The support form at `/support`, the one way a reader reaches a person. A submission passes
 * the honeypot, the per-network limit, validation and the spam filter, then is mailed to the
 * support inbox with the sender as reply-to; the page then thanks them in place of the form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isFailure, unwrap } from "@sdxc/result";
import { raw } from "@sdxc/u/general";
import { DocsPageHeader } from "@sdxc/ui/docs";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { SupportForm as SupportFormView } from "~/resources/views/support-form";

import { SUPPORT_FROM_PARAM } from "~/app/http/fields";
import { getViewer, isAuthenticated } from "~/app/http/middleware/auth";
import { SupportSchema } from "~/app/http/validators/support";
import { SEO } from "~/app/initializers/seo";
import { landingTranslate } from "~/resources/components/marketing/figures";
import { findDocPage } from "~/resources/docs/registry";
import DocsLayout from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import SupportForm from "~/resources/views/support-form";
import routes from "~/routes/web";

/** The query the form redirects back with once a message is on its way. */
export const SUPPORT_SENT_PARAM = "sent";

/** The fields a submission's values are read back from. */
const FIELDS = ["name", "email", "topic", "page", "message"] as const;

/** The submitted strings, as typed, for a form drawn again. */
function submittedValues(form: FormData | undefined): SupportFormView.Values {
	let values: SupportFormView.Values = {};
	for (let field of FIELDS) {
		let value = form?.get(field);
		if (typeof value === "string") values[field] = value;
	}
	return values;
}

/** The sender's network, which is what the burst limit counts per. */
function senderNetwork(request: Request): string {
	return request.headers.get("cf-connecting-ip") ?? "unknown";
}

/** Draws the form, issuing fresh honeypot fields on every draw that shows it. */
async function renderPage(ctx: AppContext, model: SupportFormView.Model, init?: ResponseInit) {
	let t = landingTranslate(ctx.intl, ctx.locale);
	let honeypot = model.state === "sent" ? undefined : unwrap(await ctx.honeypot.issue());

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={`${t("support.title")} · ${t("docs.title")}`}
			description={t("support.description")}
			locale={ctx.locale}
			seo={{
				canonical: SEO.canonical(routes.support.index.href()),
				schema: [
					SEO.schema.webPage({
						name: t("support.title"),
						description: t("support.description"),
						url: routes.support.index.href(),
						inLanguage: ctx.locale,
					}),
					SEO.schema.breadcrumbs([
						{ name: t("docs.eyebrow"), url: routes.docs.index.href() },
						{ name: t("support.title"), url: routes.support.index.href() },
					]),
				],
			}}
		>
			<DocsLayout t={t} isSignedIn={isAuthenticated()} activePath={routes.support.index.href()}>
				<DocsPageHeader mix={[raw({ marginBlockEnd: "0.75rem" })]}>
					<DocsPageHeader.Crumbs aria-label={t("docs.nav.crumbs")}>
						<DocsPageHeader.Crumb href={routes.docs.index.href()}>
							{t("docs.eyebrow")}
						</DocsPageHeader.Crumb>
						<DocsPageHeader.Crumb current>{t("support.title")}</DocsPageHeader.Crumb>
					</DocsPageHeader.Crumbs>
					<DocsPageHeader.Title>{t("support.title")}</DocsPageHeader.Title>
					<DocsPageHeader.Description>{t("support.description")}</DocsPageHeader.Description>
				</DocsPageHeader>
				<SupportForm t={t} {...model} honeypot={honeypot} />
			</DocsLayout>
		</DocumentLayout>,
		init,
	);
}

export default createController(routes.support, {
	actions: {
		/**
		 * The form, filled with a signed-in reader's email and the help page they came from,
		 * or the thanks once a message was sent.
		 */
		index(ctx) {
			if (ctx.url.searchParams.get(SUPPORT_SENT_PARAM) === "1") {
				return renderPage(ctx, { state: "sent", values: {}, issues: [] });
			}
			let from = ctx.url.searchParams.get(SUPPORT_FROM_PARAM) ?? "";
			return renderPage(ctx, {
				state: "idle",
				values: {
					email: getViewer()?.email ?? "",
					page: findDocPage(from) ? from : "",
				},
				issues: [],
			});
		},

		/**
		 * Mails a submission. A filled trap and a spam verdict land on the thanks as if sent,
		 * so a bot learns nothing; everything else returns the form with the message kept.
		 */
		async action(ctx) {
			let form = ctx.get(FormData);
			let values = submittedValues(form);
			let sent = redirect(
				`${routes.support.index.href()}?${new URLSearchParams({ [SUPPORT_SENT_PARAM]: "1" })}`,
				{ status: redirect.Status.SeeOther },
			);

			let trap = ctx.honeypotOutcome;
			if (isFailure(trap)) {
				ctx.log.set({ support: { outcome: "honeypot", reason: trap.error.code } });
				if (trap.error.code === "trap-filled") return sent;
				return renderPage(ctx, { state: "resubmit", values, issues: [] }, { status: 400 });
			}

			if (!(await ctx.supportDesk.admit(senderNetwork(ctx.request)))) {
				ctx.log.set({ support: { outcome: "rate_limited" } });
				return renderPage(
					ctx,
					{ state: "rate-limited", values, issues: [] },
					{ status: 429, headers: { "retry-after": "60" } },
				);
			}

			let parsed = await validate(form ?? new FormData(), SupportSchema);
			if (isFailure(parsed)) {
				ctx.log.set({ support: { outcome: "invalid" } });
				return renderPage(
					ctx,
					{ state: "invalid", values, issues: [...parsed.error.issues] },
					{ status: 400 },
				);
			}

			let sender = {
				ip: senderNetwork(ctx.request),
				userAgent: ctx.request.headers.get("user-agent") ?? undefined,
				renderedAt: trap.data.renderedAt,
				signedIn: isAuthenticated(),
			};
			let assessment = await ctx.supportDesk.assess(parsed.data, sender);
			ctx.log.set({ spam: { verdict: assessment.verdict, score: assessment.score } });
			if (assessment.verdict === "spam") {
				ctx.log.set({ support: { outcome: "spam" } });
				return sent;
			}

			let delivered = await ctx.supportDesk.deliver(parsed.data, sender);
			if (isFailure(delivered)) {
				ctx.log.warn("support.delivery_failed", { reason: delivered.error.reason });
				return renderPage(ctx, { state: "failed", values, issues: [] }, { status: 503 });
			}

			ctx.log.set({ support: { outcome: "delivered", topic: parsed.data.topic } });
			return sent;
		},
	},
});
