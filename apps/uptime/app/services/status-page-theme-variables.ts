/**
 * What a status page theme reads: the page, its services with statuses and history, open
 * incidents, published maintenance and the built-in copy, shaped for Liquid with snake_case
 * names, plus sample data in the same shape for the trial render a save runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";

import { formatDateTime, formatRange } from "@sdxc/dates";

import type { UptimeModels } from "~/app/models";
import type { ServiceStatus } from "~/app/services/status-page";
import type { PublishedMaintenance } from "~/app/services/status-page-maintenance";
import type { StatusPageOverview } from "~/app/services/status-page-overview";
import type { SelectMonitorDailyStats, SelectStatusPage } from "~/database/schema";

import { listPublishedMaintenance } from "~/app/services/status-page-maintenance";
import { loadStatusPageOverview } from "~/app/services/status-page-overview";
import routes from "~/routes/web";

/** A service as a theme receives it, under the name the page publishes. */
export interface ThemeMonitor {
	id: string;
	kind: "http" | "dns" | "tcp" | "flow";
	name: string;
	status: ServiceStatus;
	status_label: string;
	/** The share of successful checks over the window as a percentage string, `null` without data. */
	uptime: string | null;
	/** One entry per day with checks, oldest first, for `<uptime-bar>`. */
	history: Array<
		Pick<SelectMonitorDailyStats, "date" | "status" | "total_checks" | "successful_checks">
	>;
}

/** A cron job as a theme receives it. */
export interface ThemeCronJob {
	id: string;
	name: string;
	status: ServiceStatus;
	status_label: string;
	schedule: string;
	/** ISO 8601, `null` before the first ping. */
	last_ping_at: string | null;
	last_ping_label: string;
}

/** A service in an incident: down or degraded now. */
export interface ThemeIncident {
	name: string;
	status: ServiceStatus;
	status_label: string;
	/** When the incident's first alert fired, ISO 8601; `null` when no alert recorded it. */
	since: string | null;
}

/** A maintenance window the page publishes, at its current or next occurrence. */
export interface ThemeMaintenance {
	id: string;
	name: string;
	starts_at: string;
	ends_at: string;
	in_progress: boolean;
	when: string;
	affects: string[];
	affects_label: string;
	calendar_url: string;
}

/** Everything a theme template can read; `page` and `labels` reach partials too. */
export interface ThemeVariables {
	page: {
		name: string;
		title: string;
		description: string | null;
		logo_url: string | null;
		url: string;
	};
	overall_status: ServiceStatus;
	overall_status_label: string;
	show_overall_status: boolean;
	monitors: ThemeMonitor[];
	cron_jobs: ThemeCronJob[];
	incidents: ThemeIncident[];
	maintenance: ThemeMaintenance[];
	calendar: { feed_url: string; webcal_url: string; google_url: string };
	updated_at: string;
	home_url: string;
	/** The built-in page's copy in the visitor's language. */
	labels: ThemeLabels;
}

/** The built-in page's copy a theme reads under `labels`, one entry per sentence it shows. */
export interface ThemeLabels {
	maintenance_title: string;
	maintenance_none: string;
	maintenance_in_progress: string;
	add_to_calendar: string;
	subscribe: string;
	subscribe_calendar: string;
	subscribe_google: string;
	feed_url: string;
	empty: string;
	cron_jobs_title: string;
	schedule: string;
	last_ping: string;
	dns_coverage: string;
	last_updated: string;
	powered_by: string;
}

/** What {@link themeVariables} reads to describe a page. */
export interface ThemeVariableInput {
	page: SelectStatusPage;
	overview: StatusPageOverview;
	maintenance: Array<PublishedMaintenance & { next: { start: number; end: number } }>;
	/** The first alert of each service's open incident, by service id. */
	incidentStarts: Map<string, number | null>;
	urls: {
		page: string;
		home: string;
		feed: string;
		webcal: string;
		google: string;
		maintenanceEvent(windowId: string): string;
	};
	t: Translate;
	locale: string;
	now: number;
	renderedAt: Date;
}

/**
 * Describes a page in the shape its theme reads: published names, statuses with their
 * labels in the visitor's language, and dates both as ISO strings and as worded text.
 */
export function themeVariables(input: ThemeVariableInput): ThemeVariables {
	let { page, overview, t, locale } = input;
	let statusLabel = (status: ServiceStatus) => t(`statusPage.status.${status}`);
	let overall = overview.overallStatus === "unknown" ? "operational" : overview.overallStatus;

	return {
		page: {
			name: page.name,
			title: page.title,
			description: page.description,
			logo_url: page.logo_url,
			url: input.urls.page,
		},
		overall_status: overall,
		overall_status_label: t(`statusPage.banner.${overall}`),
		show_overall_status: page.show_overall_status,
		monitors: overview.barServices.map((service) => ({
			id: service.id,
			kind: service.kind,
			name: service.name,
			status: service.status,
			status_label: statusLabel(service.status),
			uptime: uptimePercentage(service.days),
			history: service.days.map((day) => ({
				date: day.date,
				status: day.status,
				total_checks: day.total_checks,
				successful_checks: day.successful_checks,
			})),
		})),
		cron_jobs: overview.cronServices.map((service) => ({
			id: service.id,
			name: service.name,
			status: service.status,
			status_label: statusLabel(service.status),
			schedule: service.cronExpression,
			last_ping_at: service.lastPingAt ? new Date(service.lastPingAt).toISOString() : null,
			last_ping_label: service.lastPingAt
				? formatDateTime(new Date(service.lastPingAt), { locale, timeZone: "UTC" })
				: t("statusPage.cronJobs.never"),
		})),
		incidents: [...overview.barServices, ...overview.cronServices]
			.filter((service) => service.status === "down" || service.status === "degraded")
			.map((service) => {
				let since = input.incidentStarts.get(service.id) ?? null;
				return {
					name: service.name,
					status: service.status,
					status_label: statusLabel(service.status),
					since: since === null ? null : new Date(since).toISOString(),
				};
			}),
		maintenance: input.maintenance.map((entry) => ({
			id: entry.window.id,
			name: entry.window.name,
			starts_at: new Date(entry.next.start).toISOString(),
			ends_at: new Date(entry.next.end).toISOString(),
			in_progress: entry.next.start <= input.now,
			when: t("statusPage.maintenance.when", {
				range: formatRange(new Date(entry.next.start), new Date(entry.next.end), {
					locale,
					timeZone: "UTC",
					timeStyle: "short",
				}),
			}),
			affects: entry.affected,
			affects_label:
				entry.affected.length > 0
					? t("statusPage.maintenance.affects", { services: entry.affected.join(", ") })
					: "",
			calendar_url: input.urls.maintenanceEvent(entry.window.id),
		})),
		calendar: {
			feed_url: input.urls.feed,
			webcal_url: input.urls.webcal,
			google_url: input.urls.google,
		},
		updated_at: input.renderedAt.toISOString(),
		home_url: input.urls.home,
		labels: themeLabels(t, input.renderedAt, locale),
	};
}

/**
 * When each down or degraded service's open incident began, read from its alert history.
 * Operational services read nothing, so a calm page costs no queries.
 */
export async function loadIncidentStarts(
	models: UptimeModels,
	overview: StatusPageOverview,
): Promise<Map<string, number | null>> {
	let affected = [...overview.barServices, ...overview.cronServices].filter(
		(service) => service.status === "down" || service.status === "degraded",
	);
	let starts = await Promise.all(
		affected.map(
			async (service) =>
				[service.id, await models.alertEvents.openIncidentSince(service.id)] as const,
		),
	);
	return new Map(starts);
}

/**
 * The windows a page publishes that are running or still to come, each with its next
 * occurrence; a window with none left is dropped, as the page shows only what lies ahead.
 */
export async function upcomingMaintenance(
	models: UptimeModels,
	page: SelectStatusPage,
	overview: StatusPageOverview,
	now: number,
): Promise<ThemeVariableInput["maintenance"]> {
	let services = [...overview.barServices, ...overview.cronServices].map((service) => ({
		type: service.kind,
		id: service.id,
		name: service.name,
	}));
	let published = await listPublishedMaintenance(models, page, services, now);
	return published.flatMap((entry) => (entry.next ? [{ ...entry, next: entry.next }] : []));
}

/**
 * The addresses a page's theme links to, absolute where a visitor's calendar app subscribes
 * and relative where the page links to itself.
 *
 * @param slug - The page's public slug
 * @param origin - The request's URL, whose host the calendar feeds carry
 */
export function themeUrls(slug: string, origin: URL): ThemeVariableInput["urls"] {
	let feed = new URL(routes.statusPageCalendar.href({ slug }), origin);
	let webcal = `webcal://${feed.host}${feed.pathname}`;
	return {
		page: routes.statusPage.href({ slug }),
		home: routes.home.href(),
		feed: feed.toString(),
		webcal,
		google: `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`,
		maintenanceEvent: (windowId) => routes.statusPageMaintenanceEvent.href({ slug, windowId }),
	};
}

/**
 * Loads everything a page's theme reads and shapes it, for a render outside the public page's
 * own request, such as the editor's preview of an unsaved theme.
 */
export async function loadThemeVariables(
	models: UptimeModels,
	page: SelectStatusPage,
	request: { url: URL; t: Translate; locale: string; now: number },
): Promise<ThemeVariables> {
	let overview = await loadStatusPageOverview(models, page);
	let [maintenance, incidentStarts] = await Promise.all([
		upcomingMaintenance(models, page, overview, request.now),
		loadIncidentStarts(models, overview),
	]);
	return themeVariables({
		page,
		overview,
		maintenance,
		incidentStarts,
		urls: themeUrls(page.slug, request.url),
		t: request.t,
		locale: request.locale,
		now: request.now,
		renderedAt: new Date(request.now),
	});
}

/**
 * Data in every shape a theme reads, for the trial render a save runs: one service of each
 * status, one with no history yet, a cron job, an incident and maintenance in progress.
 *
 * @param t - Translates the labels
 */
export function sampleThemeVariables(t: Translate): ThemeVariables {
	let now = new Date("2026-01-31T12:00:00Z");
	let history = [
		{ date: "2026-01-30", status: "up" as const, total_checks: 1440, successful_checks: 1440 },
		{ date: "2026-01-31", status: "degraded" as const, total_checks: 720, successful_checks: 700 },
	];
	let monitors: ThemeMonitor[] = (["operational", "degraded", "down", "unknown"] as const).map(
		(status, index) => ({
			id: `sample-${index}`,
			kind: "http",
			name: `Service ${index + 1}`,
			status,
			status_label: t(`statusPage.status.${status}`),
			uptime: status === "unknown" ? null : "99.13",
			history: status === "unknown" ? [] : history,
		}),
	);
	return {
		page: {
			name: "Sample",
			title: "Sample status",
			description: "Sample description",
			logo_url: "https://example.com/logo.png",
			url: "/status/sample",
		},
		overall_status: "degraded",
		overall_status_label: t("statusPage.banner.degraded"),
		show_overall_status: true,
		monitors,
		cron_jobs: [
			{
				id: "sample-cron",
				name: "Nightly backup",
				status: "operational",
				status_label: t("statusPage.status.operational"),
				schedule: "0 3 * * *",
				last_ping_at: now.toISOString(),
				last_ping_label: now.toISOString(),
			},
		],
		incidents: [
			{
				name: "Service 3",
				status: "down",
				status_label: t("statusPage.status.down"),
				since: now.toISOString(),
			},
		],
		maintenance: [
			{
				id: "sample-window",
				name: "Database upgrade",
				starts_at: now.toISOString(),
				ends_at: now.toISOString(),
				in_progress: true,
				when: now.toISOString(),
				affects: ["Service 1"],
				affects_label: t("statusPage.maintenance.affects", { services: "Service 1" }),
				calendar_url: "/status/sample/maintenance/sample-window.ics",
			},
		],
		calendar: {
			feed_url: "https://example.com/status/sample/maintenance.ics",
			webcal_url: "webcal://example.com/status/sample/maintenance.ics",
			google_url: "https://calendar.google.com/calendar/render",
		},
		updated_at: now.toISOString(),
		home_url: "/",
		labels: themeLabels(t, now, "en"),
	};
}

/** The built-in page's copy, so a theme starting from the default reads in the visitor's language. */
function themeLabels(t: Translate, renderedAt: Date, locale: string): ThemeLabels {
	return {
		maintenance_title: t("statusPage.maintenance.title"),
		maintenance_none: t("statusPage.maintenance.none"),
		maintenance_in_progress: t("statusPage.maintenance.inProgress"),
		add_to_calendar: t("statusPage.maintenance.addToCalendar"),
		subscribe: t("statusPage.maintenance.subscribe"),
		subscribe_calendar: t("statusPage.maintenance.subscribeCalendar"),
		subscribe_google: t("statusPage.maintenance.subscribeGoogle"),
		feed_url: t("statusPage.maintenance.feedUrl"),
		empty: t("statusPage.empty.description"),
		cron_jobs_title: t("statusPage.cronJobs.title"),
		schedule: t("statusPage.cronJobs.schedule"),
		last_ping: t("statusPage.cronJobs.lastPing"),
		dns_coverage: t("statusPage.dns.coverage"),
		last_updated: t("statusPage.footer.lastUpdated", {
			date: formatDateTime(renderedAt, { locale, timeZone: "UTC" }),
		}),
		powered_by: t("statusPage.footer.poweredBy"),
	};
}

/** Uptime over the loaded days as the bar captions it, `null` when no check ran. */
function uptimePercentage(days: SelectMonitorDailyStats[]): string | null {
	let total = 0;
	let successful = 0;
	for (let day of days) {
		total += day.total_checks;
		successful += day.successful_checks;
	}
	if (total === 0) return null;
	let percentage = (successful / total) * 100;
	return percentage.toFixed(percentage === 100 ? 0 : 2);
}
