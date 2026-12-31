/**
 * Home controller — the public marketing homepage, product-led: the dashboard in the hero,
 * real product figures, a free check, the features, the API and MCP surface, browser
 * flows, pricing from `config/pricing.ts`, the FAQ and a closing call, inside `MarketingLayout`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { createAction } from "remix/router";

import { getViewer } from "~/app/http/middleware/auth";
import { LOCATION_HINTS, MIN_INTERVAL_SECONDS } from "~/app/http/validators/monitor";
import { productPageSchema, SEO, siteOrganization, siteWebsite } from "~/app/initializers/seo";
import { PING_RETENTION_DAYS } from "~/app/models/cron-job-pings";
import { isDevLoginEnabled } from "~/app/services/dev-login";
import { estimateFromQuery } from "~/app/services/pricing-estimate";
import { REPORT_MONITOR_TYPES } from "~/app/services/reports/request";
import { trialTurnstileSiteKey } from "~/app/services/trial/guard";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout, { buildMarketingChrome } from "~/resources/layouts/marketing";
import HomeView, { homeFaqs, pricingCopyValues } from "~/resources/views/marketing/home";
import { homeFeatures } from "~/resources/views/marketing/home/features";
import { PRICING_BILL_FRAME, PricingBill } from "~/resources/views/marketing/pricing-estimate";
import routes from "~/routes/web";

/** GET / — the public marketing homepage. */
export default createAction(routes.home, async (ctx) => {
	/**
	 * The pricing estimate's live bill re-requests this page as a frame while the reader types;
	 * it gets the bill alone, priced from the same query, and caches apart from the full page.
	 */
	if (ctx.request.headers.get("X-Remix-Target") === PRICING_BILL_FRAME) {
		return ctx.render(
			<PricingBill
				estimate={estimateFromQuery(ctx.url.searchParams)}
				t={ctx.intl.t}
				locale={ctx.locale}
			/>,
			{ headers: { Vary: "X-Remix-Target" } },
		);
	}

	let isSignedIn = getViewer() !== null;
	let chrome = buildMarketingChrome(ctx.intl.t);
	let t = ctx.intl.t;
	/** Signed-out visitors land here from every guarded page, so the local login is linked here. */
	let devLogin = isDevLoginEnabled(ctx.url)
		? { href: routes.devLogin.index.href(), label: t("page.devLogin.link") }
		: undefined;

	/**
	 * Each figure is read from the code that enforces it — the monitor kinds a team creates,
	 * the probe regions and interval floor the monitor form accepts, the ping-history window —
	 * so the strip changes with the product and never overstates it.
	 */
	let figures = [
		{
			value: String(REPORT_MONITOR_TYPES.length),
			label: t("landing.trustIndicators.monitorTypes"),
		},
		{ value: String(LOCATION_HINTS.length), label: t("landing.trustIndicators.globalRegions") },
		{
			value: String(PING_RETENTION_DAYS),
			label: t("landing.trustIndicators.daysDataRetention"),
		},
		{
			value: `${MIN_INTERVAL_SECONDS / 60}min`,
			label: t("landing.trustIndicators.minCheckInterval"),
		},
	];

	/**
	 * The try-it form's honeypot fields, which `/try` verifies before it spends a challenge
	 * verification or a probe. Issuing fails only without a signing secret, which the route's
	 * honeypot middleware always configures.
	 */
	let honeypot = unwrap(await ctx.honeypot.issue());

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={t("landing.meta.title")}
			locale={ctx.locale}
			seo={{
				description: t("landing.meta.description"),
				canonical: SEO.canonical(ctx.url),
				schema: [
					siteOrganization(),
					siteWebsite(),
					...productPageSchema({
						name: "Uptime",
						description: t("landing.meta.description"),
						url: ctx.url,
						featureList: homeFeatures(t).map((feature) => feature.title),
						faqs: homeFaqs(t, pricingCopyValues(ctx.locale)),
					}),
				],
			}}
		>
			<MarketingLayout isSignedIn={isSignedIn} devLogin={devLogin} {...chrome}>
				<HomeView
					isSignedIn={isSignedIn}
					intl={ctx.intl}
					locale={ctx.locale}
					figures={figures}
					estimate={estimateFromQuery(ctx.url.searchParams)}
					honeypot={honeypot}
					turnstileSiteKey={trialTurnstileSiteKey()}
				/>
			</MarketingLayout>
		</DocumentLayout>,
		{ headers: { Vary: "X-Remix-Target" } },
	);
});
