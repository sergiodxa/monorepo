/**
 * The log of the team's notices: one in each state, one event alone, filters nothing matches, and
 * before anything was sent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { minutesAgo, STORY_INTL, STORY_LOCALE, STORY_NOW, STORY_TEAM } from "~/app/test/stories";
import { alert, alertEvent, DAY, LONG_NAME } from "~/app/test/story-records";
import AlertHistoryView from "~/resources/views/alerts/history";

const URL_OF_LOG = "https://uptime.example.com/app/acme/alerts/history";

/** What every state of the log is shown with. */
const PAGE = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	locale: STORY_LOCALE,
	now: STORY_NOW,
	url: new URL(URL_OF_LOG),
	alerts: [alert(), alert({ id: "alert_long", name: LONG_NAME })],
	events: [
		alertEvent({ id: "event_8", status: "pending", sent_at: minutesAgo(0) }),
		alertEvent({ id: "event_7", event_type: "up", sent_at: minutesAgo(4) }),
		alertEvent({ id: "event_6", status: "skipped_cooldown", sent_at: minutesAgo(8) }),
		alertEvent(),
		alertEvent({
			id: "event_4",
			alert_id: "alert_long",
			monitor_name: "exports-primary.internal.eu-central-1.acme.example.com",
			event_type: "degraded",
			status: "failed",
			error_message:
				"https://hooks.example.com/services/team/channel/example answered 410 channel_is_archived",
			sent_at: minutesAgo(3 * 60),
		}),
		alertEvent({ id: "event_3", status: "skipped_cap", sent_at: minutesAgo(9 * 60) }),
		alertEvent({
			id: "event_2",
			alert_id: "alert_deleted",
			monitor_name: null,
			sent_at: minutesAgo(40 * DAY),
		}),
	],
};

export default {
	everyStatus: () => <AlertHistoryView {...PAGE} />,
	filtered: () => (
		<AlertHistoryView {...PAGE} url={new URL("?event=down&status=skipped", URL_OF_LOG)} />
	),
	noResults: () => (
		<AlertHistoryView {...PAGE} url={new URL("?event=up&status=failed", URL_OF_LOG)} />
	),
	empty: () => <AlertHistoryView {...PAGE} events={[]} />,
} satisfies Stories;
