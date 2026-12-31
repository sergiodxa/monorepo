/**
 * Stories for the status page a team publishes: every service up, an outage with work in
 * progress, long names, planned maintenance, and a page nothing was added to yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { StatusPageOverview } from "~/app/services/status-page-overview";

import { minutesAgo, STORY_LOCALE, STORY_NOW, StoryPage } from "~/app/test/stories";
import {
	days,
	maintenanceWindow,
	service,
	STORY_STATUS_PAGE,
	STORY_T,
} from "~/app/test/stories-public";
import PublicStatusPageView from "~/resources/views/status-pages/public-page";
/** A page with every service up and nothing planned, which each story changes a part of. */
const PAGE = {
	page: STORY_STATUS_PAGE,
	overview: {
		overallStatus: "operational",
		barServices: [
			service("store", "Store", "operational", days(90, { 40: "degraded" })),
			service("api", "API", "operational", days()),
			service("dns", "example.com nameservers", "operational", days(30), "dns"),
		],
		cronServices: [
			{
				kind: "cron",
				id: "backup",
				name: "Nightly backup",
				cronExpression: "0 3 * * *",
				lastPingAt: minutesAgo(750),
				status: "operational",
			},
		],
	} satisfies StatusPageOverview,
	maintenance: [],
	urls: {
		feed: "https://uptime.example.com/status/acme/maintenance.ics",
		webcal: "webcal://uptime.example.com/status/acme/maintenance.ics",
		google: "https://calendar.google.com/calendar/r?cid=acme",
	},
	now: STORY_NOW,
	renderedAt: new Date(STORY_NOW),
	t: STORY_T,
	locale: STORY_LOCALE,
};

export default {
	Operational: () => (
		<StoryPage>
			<PublicStatusPageView {...PAGE} />
		</StoryPage>
	),
	"Outage during maintenance": () => (
		<StoryPage>
			<PublicStatusPageView
				{...PAGE}
				overview={{
					overallStatus: "down",
					barServices: [
						service("store", "Store", "down", days(90, { 0: "down", 1: "degraded" })),
						service("api", "API", "degraded", days(90, { 0: "degraded" })),
						service("checkout", "Checkout", "operational", days(), "flow"),
						service("ftp", "File transfer", "unknown", [], "tcp"),
					],
					cronServices: [
						{
							kind: "cron",
							id: "reports",
							name: "Daily report",
							cronExpression: "30 6 * * 1-5",
							lastPingAt: null,
							status: "down",
						},
					],
				}}
				maintenance={[
					{
						window: maintenanceWindow({ starts_at: minutesAgo(20), ends_at: minutesAgo(-40) }),
						affected: ["Store", "API"],
						next: { start: minutesAgo(20), end: minutesAgo(-40) },
					},
				]}
			/>
		</StoryPage>
	),
	"Planned maintenance": () => (
		<StoryPage>
			<PublicStatusPageView
				{...PAGE}
				maintenance={[
					{
						window: maintenanceWindow(),
						affected: ["Store", "API", "Nightly backup"],
						next: { start: minutesAgo(-2880), end: minutesAgo(-2940) },
					},
					{
						window: maintenanceWindow({
							id: "window_weekly",
							name: "Weekly restart",
							is_recurring: true,
							recurring_pattern: "weekly:sunday:02:00-02:30",
						}),
						affected: [],
						next: { start: minutesAgo(-5000), end: minutesAgo(-5030) },
					},
				]}
			/>
		</StoryPage>
	),
	"Long names": () => (
		<StoryPage>
			<PublicStatusPageView
				{...PAGE}
				page={{
					...STORY_STATUS_PAGE,
					title: "Acme International Logistics and Warehousing Platform Status",
				}}
				overview={{
					overallStatus: "degraded",
					barServices: [
						service(
							"long",
							"Customer invoices, credit notes and payment reminders for every European region",
							"degraded",
							days(90, { 0: "degraded" }),
						),
						service(
							"host",
							"payments-gateway.eu-central-1.internal-services.example.com",
							"operational",
							days(),
						),
					],
					cronServices: [
						{
							kind: "cron",
							id: "export",
							name: "Nightly export of every customer invoice to the accounting archive in Frankfurt",
							cronExpression: "*/15 0-6,18-23 1-15 * 1-5",
							lastPingAt: minutesAgo(30),
							status: "degraded",
						},
					],
				}}
			/>
		</StoryPage>
	),
	"No services": () => (
		<StoryPage>
			<PublicStatusPageView
				{...PAGE}
				overview={{ overallStatus: "operational", barServices: [], cronServices: [] }}
			/>
		</StoryPage>
	),
} satisfies Stories;
