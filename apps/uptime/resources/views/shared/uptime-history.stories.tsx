/**
 * A monitor's last 90 days as one strip: with bad days, checked for a week only, and never
 * checked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_LOCALE, STORY_NOW } from "~/app/test/stories";
import { dailyStats } from "~/app/test/story-records";
import UptimeHistory from "~/resources/views/shared/uptime-history";

/** What every state of the strip is shown with. */
const STRIP = {
	title: STORY_INTL.t("page.tcpMonitorDetail.history.title"),
	intl: STORY_INTL,
	locale: STORY_LOCALE,
	now: STORY_NOW,
};

export default {
	withBadDays: () => (
		<UptimeHistory {...STRIP} dailyStats={dailyStats("tcp", 90, { 0: 2, 12: 15, 40: 24 })} />
	),
	firstWeek: () => <UptimeHistory {...STRIP} dailyStats={dailyStats("tcp", 7)} />,
	neverChecked: () => <UptimeHistory {...STRIP} dailyStats={[]} />,
} satisfies Stories;
