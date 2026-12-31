/**
 * Sample rows for the signed-in pages' stories, one builder per table. Each answers a complete
 * row of the story team with something ordinary in every column, and takes the columns a story
 * is about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {
	SelectCronJobMonitor,
	SelectCronJobPing,
	SelectMonitor,
	SelectMonitorContentCheck,
	SelectMonitorDailyStats,
} from "~/database/schema";

import { minutesAgo, STORY_TEAM } from "~/app/test/stories";

/** Minutes in a day. */
export const DAY = 1440;

/** A name long enough to wrap or be cut wherever it is shown. */
export const LONG_NAME =
	"Nightly export of every customer invoice to the accounting archive in Frankfurt";

/** A cron job that reported on time a few minutes ago. */
export function cronJob(row: Partial<SelectCronJobMonitor> = {}): SelectCronJobMonitor {
	return {
		id: "cron_backup",
		created_at: minutesAgo(60 * DAY),
		updated_at: minutesAgo(10 * DAY),
		team_id: STORY_TEAM.id,
		name: "Database backup",
		description: null,
		cron_expression: "0 * * * *",
		grace_period_seconds: 300,
		timezone: "UTC",
		status: "healthy",
		alert_on_late: false,
		last_ping_at: minutesAgo(30),
		next_expected_at: minutesAgo(-30),
		enabled_at: minutesAgo(60 * DAY),
		...row,
	};
}

/** A run a cron job reported, on time. */
export function cronJobPing(row: Partial<SelectCronJobPing> = {}): SelectCronJobPing {
	return {
		id: "ping_1",
		created_at: minutesAgo(30),
		cron_job_monitor_id: "cron_backup",
		was_on_time: true,
		source_ip: "203.0.113.7",
		user_agent: "curl/8.7.1",
		...row,
	};
}

/**
 * The daily totals of a monitor for its last `days` days, all up but the ones `failed` names by
 * how many days ago they were, with the checks that failed on each.
 */
export function dailyStats(
	type: SelectMonitorDailyStats["monitor_type"],
	days: number,
	failed: Record<number, number> = {},
): SelectMonitorDailyStats[] {
	return Array.from({ length: days }, (_, ago) => {
		let failures = failed[ago] ?? 0;
		let status = failures === 0 ? ("up" as const) : ("degraded" as const);
		return {
			id: `stats_${type}_${ago}`,
			created_at: minutesAgo(ago * DAY),
			monitor_id: `${type}_sample`,
			monitor_type: type,
			date: new Date(minutesAgo(ago * DAY)).toISOString().slice(0, 10),
			total_checks: 24,
			successful_checks: 24 - failures,
			failed_checks: failures,
			avg_response_time_ms: 180 + ((ago * 37) % 60),
			max_response_time_ms: 420,
			p95_response_time_ms: 310,
			status: failures > 12 ? ("down" as const) : status,
		};
	});
}

/** An HTTP monitor that answered a minute ago, with a certificate good for months. */
export function monitor(row: Partial<SelectMonitor> = {}): SelectMonitor {
	return {
		id: "http_home",
		created_at: minutesAgo(200 * DAY),
		updated_at: minutesAgo(20 * DAY),
		enabled_at: minutesAgo(200 * DAY),
		next_due_at: minutesAgo(-4),
		team_id: STORY_TEAM.id,
		author_id: "user_ada",
		name: "Home page",
		url: "https://acme.example.com/",
		method: "HEAD",
		expected_status: 200,
		interval_seconds: 300,
		degraded_after_ms: 5000,
		timeout_seconds: 10,
		location_hint: "weur",
		ssl_monitoring_enabled: true,
		ssl_expiry_warning_days: 30,
		ssl_expires_at: minutesAgo(-74 * DAY),
		ssl_issuer: "Let's Encrypt",
		ssl_last_checked_at: minutesAgo(9 * 60),
		ssl_status: "valid",
		ssl_expiry_source: "transparency",
		ssl_transparency_status: "found",
		ssl_transparency_checked_at: minutesAgo(9 * 60),
		last_status: "up",
		last_checked_at: minutesAgo(1),
		last_response_time_ms: 184,
		...row,
	};
}

/** A text the body of an HTTP monitor's answer has to hold. */
export function contentCheck(
	row: Partial<SelectMonitorContentCheck> = {},
): SelectMonitorContentCheck {
	return {
		id: "check_title",
		created_at: minutesAgo(90 * DAY),
		updated_at: minutesAgo(90 * DAY),
		monitor_id: "http_home",
		type: "contains",
		value: "Welcome to Acme",
		case_sensitive: false,
		is_enabled: true,
		...row,
	};
}
