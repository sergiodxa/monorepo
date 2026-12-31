/**
 * The team's DNS monitors: none yet, one in each state, one state alone, and a search that finds
 * nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { minutesAgo, STORY_INTL, STORY_LOCALE, STORY_NOW, STORY_TEAM } from "~/app/test/stories";
import { DAY, dnsMonitor, LONG_NAME } from "~/app/test/story-records";
import DnsMonitorListView from "~/resources/views/dns-monitors/list";

const URL_OF_LIST = "https://uptime.example.com/app/acme/dns";

/** What every state of the list is shown with. */
const PAGE = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	locale: STORY_LOCALE,
	now: STORY_NOW,
	url: new URL(URL_OF_LIST),
	counts: new Map([
		["dns_acme", { total: 14, watched: 12 }],
		["dns_shop", { total: 128, watched: 128 }],
		["dns_exports", { total: 3, watched: 0 }],
	]),
	monitors: [
		dnsMonitor({
			id: "dns_shop",
			name: "Shop",
			domain: "shop.example.com",
			last_status: "changed",
			registration_status: "expiring",
			registration_expires_at: minutesAgo(-5 * DAY),
		}),
		dnsMonitor({
			id: "dns_exports",
			name: LONG_NAME,
			domain: "invoices-archive.exports.eu-central-1.acme.example.com",
			last_status: "error",
			registration_status: "error",
			registration_expires_at: null,
		}),
		dnsMonitor(),
		dnsMonitor({
			id: "dns_new",
			name: "Docs",
			domain: "docs.example.com",
			last_status: null,
			last_checked_at: null,
			registration_status: "unknown",
			registration_expires_at: null,
		}),
		dnsMonitor({
			id: "dns_old",
			name: "Old brand",
			domain: "old.example.com",
			is_enabled: false,
			registration_status: "expired",
			registration_expires_at: minutesAgo(3 * DAY),
			last_checked_at: minutesAgo(40 * DAY),
		}),
	],
};

export default {
	everyStatus: () => <DnsMonitorListView {...PAGE} />,
	filtered: () => (
		<DnsMonitorListView {...PAGE} url={new URL("?status=changed&status=error", URL_OF_LIST)} />
	),
	noResults: () => <DnsMonitorListView {...PAGE} url={new URL("?q=payroll", URL_OF_LIST)} />,
	empty: () => <DnsMonitorListView {...PAGE} monitors={[]} />,
} satisfies Stories;
