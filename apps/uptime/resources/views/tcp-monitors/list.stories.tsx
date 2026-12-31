/**
 * The team's TCP monitors: none yet, one in each state, one state alone, and a search that finds
 * nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { minutesAgo, STORY_INTL, STORY_LOCALE, STORY_NOW, STORY_TEAM } from "~/app/test/stories";
import { DAY, LONG_NAME, tcpMonitor } from "~/app/test/story-records";
import TcpMonitorListView from "~/resources/views/tcp-monitors/list";

const URL_OF_LIST = "https://uptime.example.com/app/acme/tcp";

/** What every state of the list is shown with. */
const PAGE = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	locale: STORY_LOCALE,
	now: STORY_NOW,
	url: new URL(URL_OF_LIST),
	monitors: [
		tcpMonitor({
			id: "tcp_mail",
			name: "Mail",
			host: "smtp.acme.example.com",
			port: 587,
			last_status: "down",
			last_response_time_ms: null,
		}),
		tcpMonitor({
			id: "tcp_exports",
			name: LONG_NAME,
			host: "exports-primary.internal.eu-central-1.acme.example.com",
			port: 50051,
			last_status: "timeout",
			last_response_time_ms: 5000,
		}),
		tcpMonitor(),
		tcpMonitor({
			id: "tcp_cache",
			name: "Cache",
			host: "2001:db8::1c0a",
			port: 6379,
			last_status: null,
			last_checked_at: null,
			last_response_time_ms: null,
		}),
		tcpMonitor({
			id: "tcp_old",
			name: "Old database",
			is_enabled: false,
			last_checked_at: minutesAgo(40 * DAY),
		}),
	],
};

export default {
	everyStatus: () => <TcpMonitorListView {...PAGE} />,
	filtered: () => (
		<TcpMonitorListView {...PAGE} url={new URL("?status=down&q=mail", URL_OF_LIST)} />
	),
	noResults: () => <TcpMonitorListView {...PAGE} url={new URL("?q=payroll", URL_OF_LIST)} />,
	empty: () => <TcpMonitorListView {...PAGE} monitors={[]} />,
} satisfies Stories;
