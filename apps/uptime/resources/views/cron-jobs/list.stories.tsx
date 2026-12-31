/**
 * The team's cron jobs: none yet, one of each status, one status alone, and a search that finds
 * nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { minutesAgo, STORY_INTL, STORY_LOCALE, STORY_NOW, STORY_TEAM } from "~/app/test/stories";
import { cronJob, DAY, LONG_NAME } from "~/app/test/story-records";
import CronJobListView from "~/resources/views/cron-jobs/list";

const URL_OF_LIST = "https://uptime.example.com/app/acme/cron-jobs";

/** What every state of the list is shown with. */
const PAGE = {
	team: STORY_TEAM,
	url: new URL(URL_OF_LIST),
	intl: STORY_INTL,
	locale: STORY_LOCALE,
	now: STORY_NOW,
	monitors: [
		cronJob({
			id: "cron_invoices",
			name: LONG_NAME,
			cron_expression: "30 2 * * 1-5",
			timezone: "America/Argentina/Buenos_Aires",
			status: "missed",
			last_ping_at: minutesAgo(3 * DAY),
			next_expected_at: minutesAgo(-14 * 60),
		}),
		cronJob({
			id: "cron_digest",
			name: "Weekly digest",
			cron_expression: "0 9 * * 1",
			status: "late",
			last_ping_at: minutesAgo(7 * DAY),
			next_expected_at: minutesAgo(12),
		}),
		cronJob(),
		cronJob({
			id: "cron_cleanup",
			name: "Session cleanup",
			cron_expression: "*/5 * * * *",
			status: "new",
			last_ping_at: null,
			next_expected_at: null,
		}),
		cronJob({
			id: "cron_sitemap",
			name: "Sitemap",
			cron_expression: "0 0 1 * *",
			enabled_at: null,
			last_ping_at: minutesAgo(40 * DAY),
		}),
	],
};

export default {
	everyStatus: () => <CronJobListView {...PAGE} />,
	filtered: () => (
		<CronJobListView {...PAGE} url={new URL("?status=missed&q=night", URL_OF_LIST)} />
	),
	noResults: () => <CronJobListView {...PAGE} url={new URL("?q=payroll", URL_OF_LIST)} />,
	empty: () => <CronJobListView {...PAGE} monitors={[]} />,
} satisfies Stories;
