/**
 * The team's maintenance windows: some in each group, one group alone, and none yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { minutesAgo, STORY_INTL, STORY_LOCALE, STORY_NOW, STORY_TEAM } from "~/app/test/stories";
import { DAY, LONG_NAME, maintenanceWindow, SCOPE_GROUPS } from "~/app/test/story-records";
import MaintenanceWindowListView from "~/resources/views/maintenance-windows/list";

/** What every state of the list is shown with. */
const PAGE = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	locale: STORY_LOCALE,
	now: STORY_NOW,
	scopeGroups: SCOPE_GROUPS,
};

/** A window that starts in three days. */
const UPCOMING = maintenanceWindow({
	id: "window_dns",
	name: "Move the domain",
	monitor_type: "dns",
	starts_at: minutesAgo(-3 * DAY),
	ends_at: minutesAgo(-3 * DAY - 120),
});

export default {
	everyGroup: () => (
		<MaintenanceWindowListView
			{...PAGE}
			windows={[
				maintenanceWindow(),
				maintenanceWindow({
					id: "window_exports",
					name: LONG_NAME,
					monitor_type: "cron",
					monitor_id: "cron_exports",
				}),
				UPCOMING,
				maintenanceWindow({
					id: "window_ended",
					name: "New payment provider",
					monitor_type: "http",
					monitor_id: "monitor_checkout",
					starts_at: minutesAgo(4 * DAY),
					ends_at: minutesAgo(4 * DAY - 180),
					ended_early_at: minutesAgo(4 * DAY - 40),
				}),
				maintenanceWindow({
					id: "window_old",
					name: "Office move",
					monitor_type: "tcp",
					monitor_id: "gone",
					starts_at: minutesAgo(60 * DAY),
					ends_at: minutesAgo(59 * DAY),
				}),
			]}
		/>
	),
	upcomingOnly: () => <MaintenanceWindowListView {...PAGE} windows={[UPCOMING]} />,
	empty: () => <MaintenanceWindowListView {...PAGE} windows={[]} />,
} satisfies Stories;
