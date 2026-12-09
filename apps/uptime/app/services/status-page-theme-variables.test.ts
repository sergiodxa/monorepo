/**
 * Tests the variables a status page theme reads: the published page fields, each service's
 * status label, uptime and history stripped to the fields a bar draws, incidents with when
 * they began, cron jobs with their last ping, and copy in the visitor's language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createTranslator } from "@sdxc/i18n";
import { describe, expect, test } from "vitest";

import type { StatusPageOverview } from "~/app/services/status-page-overview";
import type { SelectStatusPage } from "~/database/schema";

import { themeVariables } from "~/app/services/status-page-theme-variables";
import en from "~/resources/locales/en";

let { intl } = createTranslator({
	resources: { en },
	supportedLanguages: ["en"],
	fallbackLanguage: "en",
})();

let PAGE: SelectStatusPage = {
	id: "page-1",
	created_at: 0,
	updated_at: 0,
	team_id: "team-1",
	name: "Acme",
	slug: "acme",
	title: "Acme Status",
	description: "Everything Acme runs",
	logo_url: null,
	custom_domain: null,
	is_public: true,
	show_overall_status: true,
	theme_source: null,
	theme_templates: null,
	theme_enabled: false,
};

let OVERVIEW: StatusPageOverview = {
	overallStatus: "degraded",
	barServices: [
		{
			kind: "http",
			id: "monitor-1",
			name: "API",
			status: "down",
			days: [
				{
					id: "stat-1",
					created_at: 0,
					monitor_id: "monitor-1",
					monitor_type: "http",
					date: "2026-01-30",
					total_checks: 4,
					successful_checks: 3,
					failed_checks: 1,
					avg_response_time_ms: 100,
					max_response_time_ms: 200,
					p95_response_time_ms: 150,
					status: "degraded",
				},
			],
		},
	],
	cronServices: [
		{
			kind: "cron",
			id: "cron-1",
			name: "Backup",
			cronExpression: "0 3 * * *",
			lastPingAt: null,
			status: "operational",
		},
	],
};

/** The variables for {@link PAGE} and {@link OVERVIEW}, with the API's incident open since `since`. */
function variables(since: number | null) {
	return themeVariables({
		page: PAGE,
		overview: OVERVIEW,
		maintenance: [],
		incidentStarts: new Map([["monitor-1", since]]),
		urls: {
			page: "/status/acme",
			home: "/",
			feed: "https://uptime.test/status/acme/maintenance.ics",
			webcal: "webcal://uptime.test/status/acme/maintenance.ics",
			google: "https://calendar.google.com/calendar/render",
			maintenanceEvent: (windowId) => `/status/acme/maintenance/${windowId}.ics`,
		},
		t: intl.t,
		locale: "en",
		now: Date.UTC(2026, 0, 31),
		renderedAt: new Date(Date.UTC(2026, 0, 31)),
	});
}

describe("themeVariables", () => {
	test("publishes the page's own fields and its overall status in the visitor's language", () => {
		let result = variables(null);

		expect(result.page).toEqual({
			name: "Acme",
			title: "Acme Status",
			description: "Everything Acme runs",
			logo_url: null,
			url: "/status/acme",
		});
		expect(result.overall_status).toBe("degraded");
		expect(result.overall_status_label).toBe("Partial System Outage");
		expect(result.labels.maintenance_title).toBe("Scheduled maintenance");
	});

	test("gives each service its label, uptime and a history holding only what the bar draws", () => {
		let [monitor] = variables(null).monitors;

		expect(monitor).toMatchObject({ name: "API", status: "down", status_label: "Down" });
		expect(monitor?.uptime).toBe("75.00");
		expect(monitor?.history).toEqual([
			{ date: "2026-01-30", status: "degraded", total_checks: 4, successful_checks: 3 },
		]);
	});

	test("lists each failing service as an incident, with when its first alert fired", () => {
		let since = Date.UTC(2026, 0, 31, 9, 30);

		expect(variables(since).incidents).toEqual([
			{ name: "API", status: "down", status_label: "Down", since: "2026-01-31T09:30:00.000Z" },
		]);
		expect(variables(null).incidents[0]?.since).toBeNull();
	});

	test("words a cron job that never pinged", () => {
		let [job] = variables(null).cron_jobs;

		expect(job).toMatchObject({
			schedule: "0 3 * * *",
			last_ping_at: null,
			last_ping_label: "Never",
		});
	});
});
