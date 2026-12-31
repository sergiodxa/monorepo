/**
 * One cron job: healthy with weeks of history, before its first run, and with a missed run and a
 * long description, next to the dialog that confirms deleting it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Button } from "@sdxc/ui";

import { minutesAgo, STORY_INTL, STORY_LOCALE, STORY_NOW, STORY_TEAM } from "~/app/test/stories";
import StoryIntl from "~/app/test/story-intl";
import { cronJob, cronJobPing, dailyStats, DAY, LONG_NAME } from "~/app/test/story-records";
import CronJobDetailView, { DELETE_DIALOG_ID } from "~/resources/views/cron-jobs/detail";

/** What every state of the page is shown with. */
const PAGE = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	locale: STORY_LOCALE,
	now: STORY_NOW,
	canDelete: true,
	monitor: cronJob(),
	pingUrl: "https://uptime.example.com/api/v1/cron-jobs/cron_backup/ping",
	pings: [30, 90, 150, 217, 270].map((minutes, index) =>
		cronJobPing({
			id: `ping_${index}`,
			created_at: minutesAgo(minutes),
			was_on_time: minutes !== 217,
			source_ip: index === 4 ? "2001:db8:85a3:8d3:1319:8a2e:370:7348" : "203.0.113.7",
		}),
	),
	dailyStats: dailyStats("cron", 60, { 4: 2, 21: 20, 22: 3 }),
};

/** A job nobody has reported a run of. */
const NEW_JOB = cronJob({ status: "new", last_ping_at: null, next_expected_at: null });

export default {
	healthy: () => (
		<StoryIntl>
			<CronJobDetailView {...PAGE} />
		</StoryIntl>
	),
	beforeFirstRun: () => (
		<StoryIntl>
			<CronJobDetailView {...PAGE} monitor={NEW_JOB} pings={[]} dailyStats={[]} />
		</StoryIntl>
	),
	missedAndPaused: () => (
		<StoryIntl>
			<CronJobDetailView
				{...PAGE}
				monitor={cronJob({
					name: LONG_NAME,
					cron_expression: "*/15 9-17 * * 1-5",
					timezone: "America/Argentina/Buenos_Aires",
					status: "missed",
					alert_on_late: true,
					enabled_at: null,
					last_ping_at: minutesAgo(12 * DAY),
					next_expected_at: minutesAgo(11 * DAY),
				})}
				pings={PAGE.pings.map((ping, index) => ({
					...ping,
					created_at: minutesAgo((12 + index) * DAY),
				}))}
			/>
		</StoryIntl>
	),
	deleting: () => (
		<StoryIntl>
			<Button commandfor={DELETE_DIALOG_ID} command="show-modal" data-story-press="">
				Delete
			</Button>
			<CronJobDetailView {...PAGE} />
		</StoryIntl>
	),
} satisfies Stories;
