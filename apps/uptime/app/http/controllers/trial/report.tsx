/**
 * `GET /try/report/:token` — the seven-day health report as a durable page,
 * addressed by the watch's own token since a trial has no account to guard it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { notFound } from "@sdxc/http/response/html";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { SEO } from "~/app/initializers/seo";
import { TRIAL_WATCH_DURATION_DAYS } from "~/app/models/trial-watches";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout, { buildMarketingChrome } from "~/resources/layouts/marketing";
import TrialReportView, { reportPeriod } from "~/resources/views/trial/report";
import routes from "~/routes/web";

/** The one path param, read through a schema the way every other controller reads one. */
const ParamsSchema = s.object({ token: s.string() });

/** GET /try/report/:token — one trial target's health report. */
export default createAction(routes.trial.report, async (ctx) => {
	let { token } = s.parse(ParamsSchema, ctx.params);
	let t = ctx.intl.t;
	let locale = ctx.locale;

	let watch = await ctx.models.trialWatches.findBy({ report_token: token });

	/**
	 * A token this database never issued and one whose watch has since been swept are the same
	 * answer. There is nothing to report either way, and distinguishing them would turn the URL
	 * into a way of finding out whether a guessed token is live.
	 */
	if (!watch) return notFound("Not Found");

	let now = Date.now();
	let period = reportPeriod(watch, now);
	let results = await ctx.models.trialWatchResults.listBetween(
		watch.id,
		period.from,
		watch.expires_at,
	);

	let chrome = buildMarketingChrome(t);

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={t("page.trial.report.meta.title", { days: TRIAL_WATCH_DURATION_DAYS })}
			locale={locale}
			seo={{
				description: t("page.trial.report.meta.description"),
				canonical: SEO.canonical(ctx.url),
				/**
				 * The one page on the site that must never be indexed: it is the record of somebody's
				 * own site, behind a token that would become searchable the moment a crawler stored
				 * the URL it is part of.
				 */
				robots: SEO.robotsTag({ index: false, follow: false }),
			}}
		>
			<MarketingLayout isSignedIn={false} {...chrome}>
				<TrialReportView watch={watch} results={results} now={now} t={t} locale={locale} />
			</MarketingLayout>
		</DocumentLayout>,
	);
});
