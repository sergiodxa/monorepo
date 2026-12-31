/**
 * `/try` — the public offer of a free multi-day health report on one site, and the only page
 * in this feature that sells.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { currentLog } from "@sdxc/logger";
import { isFailure, unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";
import { getContext } from "remix/middleware/async-context";
import { createController } from "remix/router";
import { Session } from "remix/session";

import type { TrialProbeState } from "~/app/http/controllers/trial/session";
import type { UptimeModels } from "~/app/models";
import type { HttpProbeOutcome } from "~/app/services/http-check";
import type { SelectTeam } from "~/database/schema";
import type { TrialMonitorOffer, TrialPageView } from "~/resources/views/trial/check";

import {
	TRIAL_PROBE,
	TRIAL_WATCH_REPEATED,
	TRIAL_WATCH_STARTED,
	takeTrialState,
} from "~/app/http/controllers/trial/session";
import { getViewer } from "~/app/http/middleware/auth";
import { MONITOR_URL_PREFILL } from "~/app/http/validators/monitor";
import { TRIAL_URL_FIELD, TURNSTILE_FIELD } from "~/app/http/validators/trial";
import { SEO } from "~/app/initializers/seo";
import { recordAdhocPing } from "~/app/services/adhoc-ping";
import { apportionCostByTeam } from "~/app/services/cost";
import {
	hostnameOf,
	trackUrlCheckCompleted,
	trackUrlCheckStarted,
} from "~/app/services/funnel-events";
import { HttpCheck } from "~/app/services/http-check";
import { trialTurnstileSiteKey, guardTrialProbe } from "~/app/services/trial/guard";
import { trialProbeOptions } from "~/app/services/trial/probe";
import { FREE_TRIAL_DAYS } from "~/config/pricing";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout, { buildMarketingChrome } from "~/resources/layouts/marketing";
import TrialCheckView from "~/resources/views/trial/check";
import routes from "~/routes/web";

/**
 * Renders `/try`, in whichever of its states the caller reached. The single code path both
 * methods answer through: the `GET` passes no result, the `POST` passes what it got, and
 * `POST /try/lead` passes the probe back with its form's error.
 *
 * @param view - What this particular request has to show.
 * @param init - The response's status and headers.
 * @returns The rendered document.
 */
export async function renderTrialPage(view: TrialPageView = {}, init?: ResponseInit) {
	let ctx = getContext();
	let t = ctx.intl.t;
	/**
	 * One set per render, since a page shows at most one form. Issuing fails only without a
	 * signing secret, which the route's honeypot middleware always configures.
	 */
	let honeypot = unwrap(await ctx.honeypot.issue());

	let chrome = buildMarketingChrome(t);

	/** How long the free report runs for, which the page's title and description both quote. */
	let days = FREE_TRIAL_DAYS;

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={t("page.trial.meta.title", { days })}
			locale={ctx.locale}
			seo={{
				description: t("page.trial.meta.description", { days }),
				canonical: SEO.canonical(new URL(routes.trial.check.index.href(), ctx.url)),
				schema: SEO.schema.webPage({
					name: t("page.trial.heading", { days }),
					description: t("page.trial.meta.description", { days }),
					url: new URL(routes.trial.check.index.href(), ctx.url).href,
					inLanguage: ctx.locale,
				}),
			}}
		>
			<MarketingLayout isSignedIn={getViewer() !== null} {...chrome}>
				<TrialCheckView
					view={view}
					honeypot={honeypot}
					turnstileSiteKey={trialTurnstileSiteKey()}
					t={t}
					locale={ctx.locale}
				/>
			</MarketingLayout>
		</DocumentLayout>,
		init,
	);
}

/** The signed-in viewer's standing, as this page needs it. */
interface TrialAccount {
	/**
	 * The team the viewer's work is attributed to: their first, the same one `/app` sends
	 * them to. `null` for a viewer with no membership at all, which signing in makes
	 * impossible but which this page will not crash over.
	 */
	team: SelectTeam | null;
	/**
	 * The team to charge this check to, or `null` when there is nobody to charge — a
	 * subscription known to be inactive, or no team. Non-null implies {@link team}.
	 */
	billedTeam: SelectTeam | null;
}

/**
 * Resolves who is asking, and whether their check can be billed.
 *
 * Answers `null` for an anonymous visitor without touching the database, which is what
 * keeps the free path exactly as cheap as it was before this page knew about accounts.
 *
 * @param models - The request's models.
 * @returns The viewer's standing, or `null` when nobody is signed in.
 */
async function resolveTrialAccount(models: UptimeModels): Promise<TrialAccount | null> {
	let viewer = getViewer();
	if (viewer === null) return null;

	let [team] = await models.teams.listForSubject(viewer.id);
	if (team === undefined) return { team: null, billedTeam: null };

	/**
	 * `stateFor`, not `isActive`: only a subscription *known* to be inactive drops
	 * the viewer onto the free path. An owner whose state cannot be determined
	 * keeps being billed, because a lookup blip must not quietly spend the public daily budget on a paying customer.
	 */
	let state = await models.subscriptions.stateFor(team.owner_id);
	return { team, billedTeam: state === "inactive" ? null : team };
}

/**
 * The offer that replaces the email capture for a signed-in viewer: a link to the
 * existing new-monitor form with the URL already filled in, since that form is
 * where the interval, region, and expected status get decided per team.
 *
 * @param account - The viewer's standing, or `null` when nobody is signed in.
 * @param url - The URL that was just checked, as the guard normalized it.
 * @returns The offer, or `undefined` when the email capture should render instead.
 */
function buildMonitorOffer(
	account: TrialAccount | null,
	url: string,
): TrialMonitorOffer | undefined {
	if (account === null) return undefined;
	if (account.team === null) return { createHref: routes.app.index.href(), subscribeHref: null };

	let team = account.team.slug;
	let query = new URLSearchParams({ [MONITOR_URL_PREFILL]: url });

	return {
		createHref: `${routes.app.team.monitors.new.href({ team })}?${query}`,
		/**
		 * The monitor can be created regardless; it simply waits to be scheduled until the
		 * subscription exists. `checkout` is the app's one entry point for that decision —
		 * it picks between a Polar checkout and the customer portal on its own.
		 */
		subscribeHref: account.billedTeam === null ? routes.app.team.checkout.href({ team }) : null,
	};
}

export default createController(routes.trial.check, {
	actions: {
		/**
		 * GET /try — the empty box, plus the receipt for whichever of the last submission's
		 * two outcomes applies: a watch opened, or the URL already had one. Reaches nothing
		 * that could cost a probe, so a crawler, a link preview, or a reload can safely land here.
		 */
		index(ctx) {
			let session = ctx.get(Session);
			let watching = takeTrialState<string>(session, TRIAL_WATCH_STARTED);
			let repeated = takeTrialState<string>(session, TRIAL_WATCH_REPEATED);

			return renderTrialPage({
				watching,
				repeated,
				prefill: ctx.url.searchParams.get(TRIAL_URL_FIELD) ?? "",
			});
		},

		/**
		 * POST /try — reads the honeypot's check first, then runs `guardTrialProbe` before any
		 * outbound fetch, then `HttpCheck` in `followRedirects: false` mode, since a redirect can
		 * only be safely evaluated by the caller that requested it and never automatically
		 */
		async action(ctx) {
			let session = ctx.get(Session);

			let target = ctx.formData.get(TRIAL_URL_FIELD);
			let token = ctx.formData.get(TURNSTILE_FIELD);
			let submitted = typeof target === "string" ? target : "";

			/**
			 * A submission that ends in a refusal must not leave the previous check claimable:
			 * the result is off the screen, so the email form that acts on it is gone too, and
			 * a probe nobody can see is one nobody should be able to post a watch for.
			 */
			session?.unset(TRIAL_PROBE);

			let trap = ctx.honeypotOutcome;
			if (isFailure(trap)) {
				currentLog()
					?.set({ trial: { probe_refused: true, refusal_reason: "honeypot" } })
					.note("trial.honeypot_refused", { detail: trap.error.code });
				if (trap.error.code === "trap-filled") return renderTrialPage({ prefill: submitted });
				return renderTrialPage({ prefill: submitted, expired: true }, { status: 400 });
			}

			let account = await resolveTrialAccount(ctx.models);
			let billedTeam = account?.billedTeam ?? null;

			if (billedTeam !== null) {
				/** Everything this request costs belongs to the team being billed. */
				apportionCostByTeam([billedTeam.id]);
			}

			let grant = await guardTrialProbe({
				target: submitted,
				token: typeof token === "string" && token !== "" ? token : null,
				request: ctx.request,
				billed: billedTeam !== null,
			});

			if (isFailure(grant)) {
				currentLog()
					?.set({ trial: { probe_refused: true, refusal_reason: grant.error.reason } })
					.note("trial.probe_refused", { detail: grant.error.detail });

				return renderTrialPage({
					refusal: {
						code: grant.error.reason,
						retryAfterSeconds: grant.error.retryAfterSeconds,
					},
					prefill: submitted,
				});
			}

			let url = grant.data.url.toString();

			/**
			 * Recorded here rather than before the guard, so a refusal — blocked target, failed
			 * challenge, or exhausted budget — never counts as a started check: the two counts
			 * measure probes that ran against probes that answered.
			 */
			trackUrlCheckStarted(ctx.log, {
				hostname: hostnameOf(url),
				sourcePage: ctx.url.pathname,
				signedIn: account !== null,
			});
			/**
			 * Options come from `trialProbeOptions`, the same builder the hourly sweep uses, so
			 * the number this page shows and the number a digest reports later are one
			 * measurement instead of two that can drift on a timeout or an expected status.
			 */
			let check = new HttpCheck(trialProbeOptions(url));

			let outcome: HttpProbeOutcome;
			try {
				outcome = await check.probe();
			} catch (error) {
				/**
				 * Only an unreachable Durable Object reaches this catch — a target that refuses,
				 * fails DNS, or times out comes back as an outcome. This fault is ours, so it is
				 * reported as ours rather than telling the visitor their site is down.
				 */
				currentLog()?.fail(error, { trial: { probe_unavailable: true } });

				return renderTrialPage({
					refusal: { code: "unavailable", retryAfterSeconds: null },
					prefill: url,
				});
			}

			let probe: TrialProbeState = {
				url,
				status: check.classify(outcome, true),
				responseStatus: outcome.responseStatus,
				responseTimeMs: outcome.responseTimeMs,
				location: outcome.location,
				checkedAt: Date.now(),
			};

			trackUrlCheckCompleted(ctx.log, {
				hostname: hostnameOf(url),
				sourcePage: ctx.url.pathname,
				signedIn: account !== null,
				status: probe.status,
				succeeded: probe.status === "up",
				responseTimeMs: probe.responseTimeMs,
			});

			if (billedTeam !== null) {
				recordAdhocPing(ctx.billing, {
					id: generateUUID(),
					team: billedTeam,
					status: probe.status,
					responseTimeMs: outcome.responseTimeMs ?? 0,
				});
			}

			/**
			 * Stored even though this response already renders it: the email form under the
			 * result is a second request, and the watch it opens must target the URL this
			 * request resolved and checked, not one posted back up from the browser.
			 */
			if (account === null) session?.set(TRIAL_PROBE, probe);

			return renderTrialPage({ probe, monitorOffer: buildMonitorOffer(account, url) });
		},
	},
});
