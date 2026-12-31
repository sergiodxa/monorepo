/**
 * A TCP monitor: with its checks loaded, never checked, while the rest is still loading, and with
 * the dialog that confirms deleting it open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories, StoryFrames } from "@sdxc/stories";

import { minutesAgo, STORY_INTL, STORY_LOCALE, STORY_NOW, STORY_TEAM } from "~/app/test/stories";
import { dailyStats, tcpMonitor, tcpResult } from "~/app/test/story-records";
import UptimeHistory from "~/resources/views/shared/uptime-history";
import TcpMonitorDetailView from "~/resources/views/tcp-monitors/detail";
import TcpMonitorResults from "~/resources/views/tcp-monitors/results";
import routes from "~/routes/web";

const { cards } = routes.app.team.tcpMonitors;
const { t } = STORY_INTL;

/** The monitor whose parts answer. */
const CHECKED = { team: STORY_TEAM.slug, monitorId: "tcp_database" };

/** The monitor nothing has checked yet, whose parts answer with nothing to show. */
const NEW = { team: STORY_TEAM.slug, monitorId: "tcp_new" };

/** What every part of the page is shown with. */
const PART = { intl: STORY_INTL, locale: STORY_LOCALE, now: STORY_NOW };

export const frames = {
	[cards.uptimeHistory.href(CHECKED)]: () => (
		<UptimeHistory
			{...PART}
			title={t("page.tcpMonitorDetail.history.title")}
			dailyStats={dailyStats("tcp", 80, { 0: 2, 12: 15 })}
		/>
	),
	[cards.results.href(CHECKED)]: () => (
		<TcpMonitorResults
			{...PART}
			results={[
				tcpResult(),
				tcpResult({
					id: "tcp_result_2",
					status: "timeout",
					response_time_ms: 5000,
					error_message: "Timed out after 5000 ms",
					checked_at: minutesAgo(6),
				}),
				tcpResult({
					id: "tcp_result_3",
					status: "down",
					response_time_ms: null,
					error_message:
						"proxy request failed, cannot connect to the specified address: db.acme.example.com:5432 refused the connection",
					checked_at: minutesAgo(11),
				}),
				tcpResult({ id: "tcp_result_4", response_time_ms: 39, checked_at: minutesAgo(16) }),
			]}
		/>
	),
	[cards.uptimeHistory.href(NEW)]: () => (
		<UptimeHistory {...PART} title={t("page.tcpMonitorDetail.history.title")} dailyStats={[]} />
	),
	[cards.results.href(NEW)]: () => <TcpMonitorResults {...PART} results={[]} />,
} satisfies StoryFrames;

/** What every state of the page is shown with. */
const PAGE = { ...PART, team: STORY_TEAM, canDelete: true };

export default {
	checked: () => <TcpMonitorDetailView {...PAGE} monitor={tcpMonitor()} />,
	neverChecked: () => (
		<TcpMonitorDetailView
			{...PAGE}
			monitor={tcpMonitor({
				id: NEW.monitorId,
				host: "exports-primary.internal.eu-central-1.acme.example.com",
				last_status: null,
				last_checked_at: null,
				last_response_time_ms: null,
			})}
		/>
	),
	deleting: () => (
		<>
			<button
				type="button"
				commandfor="delete-tcp-monitor"
				command="show-modal"
				data-story-press=""
			>
				{t("page.tcpMonitors.table.actions.delete")}
			</button>
			<TcpMonitorDetailView {...PAGE} monitor={tcpMonitor()} />
		</>
	),
} satisfies Stories;
