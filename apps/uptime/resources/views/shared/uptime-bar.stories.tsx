/**
 * Stories for the 90-day bar: a clean record, one with bad days, a service added last week, one
 * with no history, and a full record in the narrowest column a phone gives it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { is } from "@sdxc/u/size";

import { STORY_NOW } from "~/app/test/stories";
import { days, STORY_T } from "~/app/test/stories-public";
import UptimeBar from "~/resources/views/shared/uptime-bar";
/** What every bar is captioned with. */
const CAPTIONS = {
	labels: {
		daysAgo: STORY_T("statusPage.uptimeBar.daysAgo"),
		today: STORY_T("statusPage.uptimeBar.today"),
		legend: {
			full: STORY_T("statusPage.uptimeBar.legend.full"),
			partial: STORY_T("statusPage.uptimeBar.legend.partial"),
			down: STORY_T("statusPage.uptimeBar.legend.down"),
			noData: STORY_T("statusPage.uptimeBar.legend.noData"),
		},
	},
	formatUptime: (percentage: string) =>
		STORY_T("statusPage.uptimeBar.tooltip.uptime", { percentage }),
	now: STORY_NOW,
};
export default {
	"All up": () => <UptimeBar days={days()} {...CAPTIONS} />,
	"Bad days": () => (
		<UptimeBar days={days(90, { 2: "degraded", 31: "down", 32: "degraded" })} {...CAPTIONS} />
	),
	"Added last week": () => <UptimeBar days={days(7)} {...CAPTIONS} />,
	"No history": () => <UptimeBar days={[]} {...CAPTIONS} />,
	Narrow: () => (
		<div mix={is("280px")}>
			<UptimeBar days={days()} {...CAPTIONS} />
		</div>
	),
} satisfies Stories;
