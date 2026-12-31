/**
 * An HTTP monitor: healthy, with a certificate about to expire, never checked, and while its
 * figures are still loading.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories, StoryFrames } from "@sdxc/stories";

import { minutesAgo, STORY_INTL, STORY_LOCALE, STORY_NOW, STORY_TEAM } from "~/app/test/stories";
import { dailyStats, DAY, monitor } from "~/app/test/story-records";
import {
	P99ResponseTimeCard,
	SlowestResultCard,
	UptimeCard,
	UsageCard,
} from "~/resources/views/monitors/cards";
import MonitorDetailView from "~/resources/views/monitors/detail";
import MonitorUptimeHistory from "~/resources/views/monitors/uptime-history";
import routes from "~/routes/web";

const { cards } = routes.app.team.monitors;

/** The monitor whose figures answer; every other one keeps its placeholders. */
const HEALTHY = { team: STORY_TEAM.slug, monitorId: "http_home" };

/** The monitor nothing has checked yet, whose cards answer with nothing to show. */
const NEW = { team: STORY_TEAM.slug, monitorId: "http_new" };

export const frames = {
	[cards.usage.href(HEALTHY)]: () => (
		<UsageCard consumed={3912} estimated={8928} intl={STORY_INTL} locale={STORY_LOCALE} />
	),
	[cards.slowestResult.href(HEALTHY)]: () => (
		<SlowestResultCard slowestResultMs={2184.6} intl={STORY_INTL} />
	),
	[cards.p99ResponseTime.href(HEALTHY)]: () => (
		<P99ResponseTimeCard p99ResponseTimeMs={612} intl={STORY_INTL} />
	),
	[cards.uptime.href(HEALTHY)]: () => <UptimeCard uptimePercent={99} intl={STORY_INTL} />,
	[cards.uptimeHistory.href(HEALTHY)]: () => (
		<MonitorUptimeHistory
			dailyStats={dailyStats("http", 70, { 3: 1, 4: 18, 31: 2 })}
			intl={STORY_INTL}
			locale={STORY_LOCALE}
			now={STORY_NOW}
		/>
	),
	[cards.usage.href(NEW)]: () => (
		<UsageCard consumed={0} estimated={null} intl={STORY_INTL} locale={STORY_LOCALE} />
	),
	[cards.slowestResult.href(NEW)]: () => (
		<SlowestResultCard slowestResultMs={null} intl={STORY_INTL} />
	),
	[cards.p99ResponseTime.href(NEW)]: () => (
		<P99ResponseTimeCard p99ResponseTimeMs={null} intl={STORY_INTL} />
	),
	[cards.uptime.href(NEW)]: () => <UptimeCard uptimePercent={null} intl={STORY_INTL} />,
	[cards.uptimeHistory.href(NEW)]: () => (
		<MonitorUptimeHistory dailyStats={[]} intl={STORY_INTL} locale={STORY_LOCALE} now={STORY_NOW} />
	),
} satisfies StoryFrames;

/** What every state of the page is shown with. */
const PAGE = { team: STORY_TEAM, intl: STORY_INTL, locale: STORY_LOCALE, now: STORY_NOW };

export default {
	healthy: () => <MonitorDetailView {...PAGE} monitor={monitor()} />,
	certificateExpiring: () => (
		<MonitorDetailView
			{...PAGE}
			monitor={monitor({
				url: "https://exports.internal.acme.example.com/v3/invoices/health?region=eu-central-1&deep=true",
				ssl_expires_at: minutesAgo(-6 * DAY),
				ssl_issuer: "DigiCert Global G2 TLS RSA SHA256 2020 CA1",
				ssl_expiry_source: "manual",
			})}
		/>
	),
	neverChecked: () => (
		<MonitorDetailView
			{...PAGE}
			monitor={monitor({
				id: NEW.monitorId,
				last_status: null,
				last_checked_at: null,
				last_response_time_ms: null,
				ssl_monitoring_enabled: false,
			})}
		/>
	),
	certificatePending: () => (
		<MonitorDetailView
			{...PAGE}
			monitor={monitor({
				id: NEW.monitorId,
				ssl_expires_at: null,
				ssl_issuer: null,
				ssl_last_checked_at: null,
				ssl_transparency_status: null,
			})}
		/>
	),
} satisfies Stories;
