/**
 * Sample rows for the signed-in pages' stories, one builder per table. Each answers a complete
 * row of the story team with something ordinary in every column, and takes the columns a story
 * is about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ScopeMonitorGroup } from "~/app/services/scope-monitors";
import type {
	SelectAlert,
	SelectAlertEvent,
	SelectApiKey,
	SelectCronJobMonitor,
	SelectCronJobPing,
	SelectDnsMonitor,
	SelectDnsMonitorRecord,
	SelectDnsMonitorResult,
	SelectFlowMonitor,
	SelectFlowMonitorResult,
	SelectMaintenanceWindow,
	SelectMonitor,
	SelectMonitorContentCheck,
	SelectMonitorDailyStats,
	SelectStatusPage,
	SelectTcpMonitor,
	SelectTcpMonitorResult,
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

/** A TCP monitor whose port answered a minute ago. */
export function tcpMonitor(row: Partial<SelectTcpMonitor> = {}): SelectTcpMonitor {
	return {
		id: "tcp_database",
		created_at: minutesAgo(90 * DAY),
		updated_at: minutesAgo(9 * DAY),
		team_id: STORY_TEAM.id,
		name: "Primary database",
		host: "db.acme.example.com",
		port: 5432,
		timeout_ms: 5000,
		interval_seconds: 300,
		next_due_at: minutesAgo(-4),
		is_enabled: true,
		last_checked_at: minutesAgo(1),
		last_status: "up",
		last_response_time_ms: 42,
		...row,
	};
}

/** A check of a TCP monitor that connected. */
export function tcpResult(row: Partial<SelectTcpMonitorResult> = {}): SelectTcpMonitorResult {
	return {
		id: "tcp_result_1",
		tcp_monitor_id: "tcp_database",
		status: "up",
		response_time_ms: 42,
		error_message: null,
		checked_at: minutesAgo(1),
		...row,
	};
}

/** A DNS monitor whose last sweep found everything in place, on a domain paid for a year. */
export function dnsMonitor(row: Partial<SelectDnsMonitor> = {}): SelectDnsMonitor {
	return {
		id: "dns_acme",
		created_at: minutesAgo(90 * DAY),
		updated_at: minutesAgo(9 * DAY),
		team_id: STORY_TEAM.id,
		name: "Acme",
		domain: "acme.example.com",
		zone_file_imported_at: minutesAgo(90 * DAY),
		interval_seconds: 86_400,
		next_due_at: minutesAgo(-18 * 60),
		is_enabled: true,
		last_checked_at: minutesAgo(6 * 60),
		last_status: "ok",
		registration_status: "valid",
		registration_expires_at: minutesAgo(-300 * DAY),
		registration_epp_statuses: ["clientTransferProhibited"],
		registrar: "Example Registrar, Inc.",
		registrant: "Acme, Inc.",
		registration_redacted: null,
		registration_warning_days: 30,
		registration_checked_at: minutesAgo(DAY),
		registration_error: null,
		registration_failures: 0,
		registration_next_check_at: minutesAgo(-6 * DAY),
		...row,
	};
}

/** A record a DNS monitor watches, still what it was when it was first seen. */
export function dnsRecord(row: Partial<SelectDnsMonitorRecord> = {}): SelectDnsMonitorRecord {
	return {
		id: "record_a",
		created_at: minutesAgo(90 * DAY),
		updated_at: minutesAgo(6 * 60),
		dns_monitor_id: "dns_acme",
		name: "acme.example.com",
		record_type: "A",
		value: "203.0.113.10",
		source: "resolver",
		is_enabled: true,
		status: "ok",
		first_seen_at: minutesAgo(90 * DAY),
		last_seen_at: minutesAgo(6 * 60),
		last_checked_at: minutesAgo(6 * 60),
		...row,
	};
}

/** A sweep of a DNS monitor that found nothing to say. */
export function dnsResult(row: Partial<SelectDnsMonitorResult> = {}): SelectDnsMonitorResult {
	return {
		id: "dns_result_1",
		dns_monitor_id: "dns_acme",
		status: "ok",
		records_checked: 14,
		records_changed: 0,
		records_missing: 0,
		records_new: 0,
		queries_failed: 0,
		response_time_ms: 38,
		error_message: null,
		checked_at: minutesAgo(6 * 60),
		...row,
	};
}

/** A DKIM key as DNS holds it, several hundred characters with nowhere to break. */
export const DKIM_KEY = `v=DKIM1; k=rsa; p=${"MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAx3s9".repeat(8)}`;

/** The spec the sample flow monitor runs. */
export const FLOW_SOURCE = `test "a member can sign in" {
	when {
		let session = http.post "https://acme.example.com/session" form {
			email: "uptime-monitor@example.com"
			password: "the monitor account's password"
		}
	}
	then {
		expect session.status 200
	}
}

test "the dashboard lists this month's invoices" {
	when {
		let invoices = http.get "https://acme.example.com/api/invoices?month=current&include=customer,payments,refunds" bearer session.json.token
	}
	then {
		expect invoices.status 200
		expect invoices.json.currency "EUR"
	}
}`;

/** A flow monitor whose last run passed. */
export function flowMonitor(row: Partial<SelectFlowMonitor> = {}): SelectFlowMonitor {
	return {
		id: "flow_sign_in",
		created_at: minutesAgo(90 * DAY),
		updated_at: minutesAgo(9 * DAY),
		team_id: STORY_TEAM.id,
		name: "Sign in and load the dashboard",
		source: FLOW_SOURCE,
		interval_seconds: 3600,
		next_due_at: minutesAgo(-40),
		is_enabled: true,
		last_checked_at: minutesAgo(20),
		last_status: "up",
		...row,
	};
}

/** A run of a flow monitor in which every test passed. */
export function flowResult(row: Partial<SelectFlowMonitorResult> = {}): SelectFlowMonitorResult {
	return {
		id: "flow_result_1",
		flow_monitor_id: "flow_sign_in",
		status: "up",
		tests_total: 2,
		tests_passed: 2,
		tests_failed: 0,
		requests_made: 2,
		failed_test: null,
		failed_at_line: null,
		failure_detail: null,
		duration_ms: 1240,
		error_message: null,
		trace_key: null,
		checked_at: minutesAgo(20),
		...row,
	};
}

/** Two or three monitors of most kinds, as a rule's scope offers them. */
export const SCOPE_GROUPS: ScopeMonitorGroup[] = [
	{
		monitorType: "http",
		monitors: [
			{ id: "monitor_home", name: "Home page" },
			{ id: "monitor_checkout", name: "Checkout" },
		],
	},
	{ monitorType: "dns", monitors: [{ id: "dns_acme", name: "Acme" }] },
	{
		monitorType: "cron",
		monitors: [
			{ id: "cron_backup", name: "Database backup" },
			{ id: "cron_exports", name: LONG_NAME },
		],
	},
];

/** An alert that emails the people on call about every monitor. */
export function alert(row: Partial<SelectAlert> = {}): SelectAlert {
	return {
		id: "alert_oncall",
		created_at: minutesAgo(60 * DAY),
		updated_at: minutesAgo(9 * DAY),
		team_id: STORY_TEAM.id,
		monitor_type: null,
		monitor_id: null,
		name: "On call",
		notify_on_recovery: true,
		cooldown_minutes: 60,
		config: {
			strategy: "email",
			config: { to: "oncall@acme.example.com", subjectPrefix: "[Uptime]" },
		},
		broken_at: null,
		broken_reason: null,
		...row,
	};
}

/** A notice that an outage started, which arrived. */
export function alertEvent(row: Partial<SelectAlertEvent> = {}): SelectAlertEvent {
	return {
		id: "event_1",
		created_at: minutesAgo(12),
		sent_at: minutesAgo(12),
		alert_id: "alert_oncall",
		monitor_id: "monitor_checkout",
		event_type: "down",
		status: "sent",
		error_message: null,
		monitor_type: "http",
		monitor_name: "Checkout",
		snapshot: null,
		delivery_ref: null,
		...row,
	};
}

/** A maintenance window over every monitor, which started half an hour ago. */
export function maintenanceWindow(
	row: Partial<SelectMaintenanceWindow> = {},
): SelectMaintenanceWindow {
	return {
		id: "window_database",
		created_at: minutesAgo(5 * DAY),
		updated_at: minutesAgo(5 * DAY),
		team_id: STORY_TEAM.id,
		monitor_type: null,
		monitor_id: null,
		name: "Database upgrade",
		starts_at: minutesAgo(30),
		ends_at: minutesAgo(-90),
		ended_early_at: null,
		suppress_alerts: true,
		show_on_status_page: true,
		is_recurring: false,
		recurring_pattern: null,
		...row,
	};
}

/** An API key a script used an hour ago, which never expires. */
export function apiKey(row: Partial<SelectApiKey> = {}): SelectApiKey {
	return {
		id: "key_deploys",
		created_at: minutesAgo(40 * DAY),
		updated_at: minutesAgo(40 * DAY),
		last_used_at: minutesAgo(60),
		expires_at: null,
		team_id: STORY_TEAM.id,
		name: "Deploy script",
		key_hash: "example-hash",
		key_prefix: "up_exampl",
		scopes: ["monitors:read", "maintenance:write"],
		...row,
	};
}

/** A public status page drawn with the built-in design. */
export function statusPage(row: Partial<SelectStatusPage> = {}): SelectStatusPage {
	return {
		id: "page_acme",
		created_at: minutesAgo(90 * DAY),
		updated_at: minutesAgo(5 * DAY),
		team_id: STORY_TEAM.id,
		name: "Acme status",
		slug: "acme",
		title: "Acme service status",
		description: "How the shop, its API and its nightly jobs are doing.",
		logo_url: null,
		custom_domain: null,
		is_public: true,
		show_overall_status: true,
		theme_source: null,
		theme_templates: null,
		theme_enabled: false,
		...row,
	};
}
