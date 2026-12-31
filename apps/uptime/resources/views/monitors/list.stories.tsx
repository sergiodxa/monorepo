/**
 * The team's HTTP monitors: none yet, one in each state, one state alone, and a search that finds
 * nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { minutesAgo, STORY_INTL, STORY_LOCALE, STORY_NOW, STORY_TEAM } from "~/app/test/stories";
import { DAY, LONG_NAME, monitor } from "~/app/test/story-records";
import MonitorListView from "~/resources/views/monitors/list";

const URL_OF_LIST = "https://uptime.example.com/app/acme/monitors";

/** What every state of the list is shown with. */
const PAGE = {
	team: STORY_TEAM,
	url: new URL(URL_OF_LIST),
	intl: STORY_INTL,
	locale: STORY_LOCALE,
	now: STORY_NOW,
	canDelete: true,
	monitors: [
		monitor({
			id: "http_checkout",
			name: "Checkout",
			url: "https://shop.example.com/checkout",
			last_status: "down",
			last_response_time_ms: 10_000,
			last_checked_at: minutesAgo(3),
		}),
		monitor({
			id: "http_exports",
			name: LONG_NAME,
			url: "https://exports.internal.acme.example.com/v3/invoices/health?region=eu-central-1&deep=true",
			last_status: "degraded",
			last_response_time_ms: 6480,
		}),
		monitor(),
		monitor({
			id: "http_docs",
			name: "Docs",
			url: "https://docs.example.com/",
			last_status: null,
			last_checked_at: null,
			last_response_time_ms: null,
		}),
		monitor({
			id: "http_legacy",
			name: "Old site",
			url: "https://old.example.com/",
			enabled_at: null,
			last_checked_at: minutesAgo(40 * DAY),
		}),
	],
};

export default {
	everyStatus: () => <MonitorListView {...PAGE} />,
	withoutDelete: () => <MonitorListView {...PAGE} canDelete={false} />,
	filtered: () => (
		<MonitorListView {...PAGE} url={new URL("?status=down&status=degraded", URL_OF_LIST)} />
	),
	noResults: () => <MonitorListView {...PAGE} url={new URL("?q=payroll", URL_OF_LIST)} />,
	empty: () => <MonitorListView {...PAGE} monitors={[]} />,
} satisfies Stories;
