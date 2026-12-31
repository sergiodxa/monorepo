/**
 * The dashboard's table on each of its tabs: with monitors in every state, with none yet, and with
 * the menu that sets how often it reloads open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_LOCALE, STORY_NOW, STORY_TEAM } from "~/app/test/stories";
import { cronJob, dnsMonitor, LONG_NAME, monitor, tcpMonitor } from "~/app/test/story-records";
import DashboardPanel from "~/resources/views/dashboard/panel";

/** What every tab is shown with. */
const PANEL = {
	team: STORY_TEAM,
	intl: STORY_INTL,
	locale: STORY_LOCALE,
	now: STORY_NOW,
	refresh: 0,
};

/** Twenty-four answers of an endpoint whose response time drifts around `base`. */
function trend(base: number) {
	return Array.from({ length: 24 }, (_, hour) => ({
		timestamp: new Date(STORY_NOW - (24 - hour) * 3_600_000).toISOString(),
		responseTimeMs: base + Math.round(Math.sin(hour / 2) * base * 0.3),
	}));
}

/** HTTP monitors, one in each state. */
const HTTP_ROWS = [
	{ monitor: monitor(), health: "up" as const, sparklinePoints: trend(180) },
	{
		monitor: monitor({ id: "monitor_long", name: LONG_NAME, last_response_time_ms: 2140 }),
		health: "degraded" as const,
		sparklinePoints: trend(2100),
	},
	{
		monitor: monitor({ id: "monitor_down", name: "Checkout", last_response_time_ms: null }),
		health: "down" as const,
		sparklinePoints: trend(420).slice(0, 9),
	},
	{
		monitor: monitor({
			id: "monitor_new",
			name: "Help center",
			last_checked_at: null,
			last_response_time_ms: null,
		}),
		health: "pending" as const,
		sparklinePoints: [],
	},
];

export default {
	http: () => <DashboardPanel {...PANEL} tab="http" httpRows={HTTP_ROWS} />,
	dns: () => (
		<DashboardPanel
			{...PANEL}
			tab="dns"
			dnsMonitors={[
				dnsMonitor(),
				dnsMonitor({
					id: "dns_long",
					name: "Exports",
					domain: "exports-primary.internal.eu-central-1.acme.example.com",
					last_status: "changed",
				}),
				dnsMonitor({ id: "dns_error", name: "Old brand", last_status: "error" }),
				dnsMonitor({ id: "dns_new", name: "Blog", last_status: null, last_checked_at: null }),
			]}
		/>
	),
	tcp: () => (
		<DashboardPanel
			{...PANEL}
			tab="tcp"
			tcpMonitors={[
				tcpMonitor(),
				tcpMonitor({ id: "tcp_slow", name: LONG_NAME, last_status: "timeout" }),
				tcpMonitor({
					id: "tcp_down",
					name: "Mail",
					host: "smtp-relay.internal.eu-central-1.acme.example.com",
					port: 587,
					last_status: "down",
					last_response_time_ms: null,
				}),
				tcpMonitor({ id: "tcp_new", name: "Cache", last_status: null, last_checked_at: null }),
			]}
		/>
	),
	cronJobs: () => (
		<DashboardPanel
			{...PANEL}
			tab="cron-jobs"
			refresh={30}
			cronJobRows={[
				{ monitor: cronJob(), schedule: "Every hour, on the hour" },
				{
					monitor: cronJob({ id: "cron_late", name: LONG_NAME, status: "late" }),
					schedule: "At 02:30 on weekdays",
				},
				{
					monitor: cronJob({ id: "cron_missed", name: "Invoices", status: "missed" }),
					schedule: "At 06:00 on the first day of the month",
				},
				{
					monitor: cronJob({ id: "cron_new", name: "Reports", status: "new", last_ping_at: null }),
					schedule: "Every 15 minutes",
				},
			]}
		/>
	),
	noHttp: () => <DashboardPanel {...PANEL} tab="http" httpRows={[]} />,
	noDns: () => <DashboardPanel {...PANEL} tab="dns" dnsMonitors={[]} />,
	noTcp: () => <DashboardPanel {...PANEL} tab="tcp" tcpMonitors={[]} />,
	noCronJobs: () => <DashboardPanel {...PANEL} tab="cron-jobs" cronJobRows={[]} />,
	refreshMenu: () => (
		<div data-story-press='[data-slot="panel-refresh"] button'>
			<DashboardPanel {...PANEL} tab="http" httpRows={HTTP_ROWS} />
		</div>
	),
} satisfies Stories;
