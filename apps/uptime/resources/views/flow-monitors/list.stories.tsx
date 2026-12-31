/**
 * The team's flow monitors: none yet, one in each state, one state alone, a search that finds
 * nothing, and the list of someone who may not delete.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { minutesAgo, STORY_INTL, STORY_LOCALE, STORY_NOW, STORY_TEAM } from "~/app/test/stories";
import { DAY, flowMonitor, LONG_NAME } from "~/app/test/story-records";
import FlowMonitorListView from "~/resources/views/flow-monitors/list";

const URL_OF_LIST = "https://uptime.example.com/app/acme/flows";

/** What every state of the list is shown with. */
const PAGE = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	locale: STORY_LOCALE,
	now: STORY_NOW,
	canDelete: true,
	url: new URL(URL_OF_LIST),
	monitors: [
		flowMonitor({ id: "flow_checkout", name: "Buy the yearly plan", last_status: "down" }),
		flowMonitor({
			id: "flow_exports",
			name: LONG_NAME,
			interval_seconds: 86_400,
			last_status: "error",
		}),
		flowMonitor(),
		flowMonitor({
			id: "flow_new",
			name: "Reset a password",
			interval_seconds: 900,
			last_status: null,
			last_checked_at: null,
		}),
		flowMonitor({
			id: "flow_old",
			name: "Old sign-in",
			is_enabled: false,
			last_checked_at: minutesAgo(40 * DAY),
		}),
	],
};

export default {
	everyStatus: () => <FlowMonitorListView {...PAGE} />,
	filtered: () => <FlowMonitorListView {...PAGE} url={new URL("?status=down", URL_OF_LIST)} />,
	noResults: () => <FlowMonitorListView {...PAGE} url={new URL("?q=payroll", URL_OF_LIST)} />,
	empty: () => <FlowMonitorListView {...PAGE} monitors={[]} />,
	rowMenu: () => (
		<div data-story-press='tbody [aria-haspopup="menu"], tbody [popovertarget], tbody [commandfor^="row-menu"]'>
			<FlowMonitorListView {...PAGE} />
		</div>
	),
} satisfies Stories;
