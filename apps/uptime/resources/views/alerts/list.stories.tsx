/**
 * The team's alerts: one per channel with every scope an alert can have, one whose channel is
 * gone, and none yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { minutesAgo, STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import { alert, DAY, LONG_NAME, SCOPE_GROUPS } from "~/app/test/story-records";
import AlertListView from "~/resources/views/alerts/list";

/** What every state of the list is shown with. */
const PAGE = { team: STORY_TEAM, intl: STORY_INTL, scopeGroups: SCOPE_GROUPS };

/** Where the sample chat channels take their messages. */
const WEBHOOK_URL = "https://hooks.example.com/services/team/channel/example";

export default {
	everyChannel: () => (
		<AlertListView
			{...PAGE}
			alerts={[
				alert({
					id: "alert_slack",
					name: "Deploys channel",
					broken_at: minutesAgo(2 * DAY),
					broken_reason: "channel_is_archived",
					config: { strategy: "slack", config: { webhookUrl: WEBHOOK_URL } },
				}),
				alert(),
				alert({
					id: "alert_webhook",
					name: LONG_NAME,
					monitor_type: "cron",
					monitor_id: "cron_exports",
					cooldown_minutes: 1,
					notify_on_recovery: false,
					config: {
						strategy: "webhook",
						config: {
							url: "https://hooks.example.com/uptime",
							secret: "example-secret",
							signature: "standard-webhooks",
						},
					},
				}),
				alert({
					id: "alert_pagerduty",
					name: "PagerDuty",
					monitor_type: "http",
					monitor_id: "monitor_checkout",
					cooldown_minutes: 0,
					config: { strategy: "pagerduty", config: { routingKey: "example-routing-key" } },
				}),
				alert({
					id: "alert_discord",
					name: "Community",
					monitor_type: "dns",
					config: { strategy: "discord", config: { webhookUrl: WEBHOOK_URL } },
				}),
				alert({ id: "alert_gone", name: "Old checkout", monitor_type: "tcp", monitor_id: "gone" }),
			]}
		/>
	),
	empty: () => <AlertListView {...PAGE} alerts={[]} />,
} satisfies Stories;
