/**
 * What the visitors' pages share in their stories: the marketing, documentation and bare
 * documents the controllers put around a view, and the sample guides, status page and free week
 * they show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { HoneypotFields } from "@sdxc/honeypot/ui";
import type { StoryFrames } from "@sdxc/stories";
import type { TableOfContents } from "@sdxc/ui";
import type { Handle, RemixNode } from "remix/component";

import { lastNDays } from "@sdxc/dates";
import { highlight } from "@sdxc/highlight/markdown";
import { Markdown } from "@sdxc/markdown";
import { headings } from "@sdxc/markdown/plugin/headings";
import { toRemix } from "@sdxc/markdown/remix";
import { unwrap } from "@sdxc/result";
import { raw } from "@sdxc/u/general";
import { font } from "@sdxc/u/typography";

import type { DocEntry, DocSection } from "~/app/services/docs-format";
import type { ServiceStatus } from "~/app/services/status-page";
import type { StatusPageOverview } from "~/app/services/status-page-overview";
import type {
	SelectMaintenanceWindow,
	SelectMonitorDailyStats,
	SelectTrialWatch,
	SelectTrialWatchResult,
} from "~/database/schema";

import { MARKDOWN_OPTIONS } from "~/app/services/docs-format";
import { estimateFromQuery } from "~/app/services/pricing-estimate";
import {
	minutesAgo,
	STORY_ASSETS,
	STORY_INTL,
	STORY_LOCALE,
	STORY_NOW,
	STORY_TEAM,
	StoryPage,
} from "~/app/test/stories";
import { docsMarkdownComponents } from "~/resources/components/docs-markdown";
import DocsLayout, { buildDocsLabels } from "~/resources/layouts/docs";
import DocumentLayout from "~/resources/layouts/document";
import MarketingLayout, {
	buildMarketingChrome,
	MARKETING_TOKENS,
} from "~/resources/layouts/marketing";
import { PricingBill } from "~/resources/views/marketing/pricing-estimate";

/** The English copy, under the short name a view takes its translator by. */
export const STORY_T = STORY_INTL.t;

/** The marketing layout's menus and footer, with the year the stories happen in. */
export const STORY_CHROME = {
	...buildMarketingChrome(STORY_T),
	copyrightLine: STORY_T("landing.footer.copyright", { year: 2026 }),
};

/** Minutes in a day. */
const DAY = 1440;

/** The fields a form carries to tell a person from a script, as one request issued them. */
export const STORY_HONEYPOT: HoneypotFields.Props = {
	tokenField: "form_token",
	token: "story",
	trapField: "website_story",
};

/** A page of the marketing site: its header above the view and its footer under it. */
export function MarketingPage(handle: Handle<{ signedIn?: boolean; children: RemixNode }>) {
	return () => (
		<DocumentLayout assets={STORY_ASSETS} locale={STORY_LOCALE} analytics={false}>
			<MarketingLayout isSignedIn={handle.props.signedIn ?? false} {...STORY_CHROME}>
				{handle.props.children}
			</MarketingLayout>
		</DocumentLayout>
	);
}

/** One band of a landing, across the whole window and in the type the marketing site is set in. */
export function BandPage(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<StoryPage>
			<main mix={[font("sans"), raw(MARKETING_TOKENS)]}>{handle.props.children}</main>
		</StoryPage>
	);
}

/** A part of the public site, in the type its pages are set in. */
export function PublicPart(handle: Handle<{ children: RemixNode }>) {
	return () => <div mix={[font("sans"), raw(MARKETING_TOKENS)]}>{handle.props.children}</div>;
}

/** Answers the pricing estimate's bill for the monitors named in the frame's address. */
export const STORY_BILL_FRAME = {
	"/": (url) => (
		<PricingBill estimate={estimateFromQuery(url.searchParams)} t={STORY_T} locale={STORY_LOCALE} />
	),
} satisfies StoryFrames;

/** One guide, filed under `section`. */
export function doc(
	path: string,
	title: string,
	description: string,
	section: string,
	order = 1,
): DocEntry {
	return {
		path,
		frontmatter: {
			title,
			description,
			section: { title: section, order },
			order,
			lastUpdated: "2026-10-31",
			notice: undefined,
			next: undefined,
			keywords: undefined,
		},
	};
}

/** The guides the documentation's stories list, by the section the sidebar files them under. */
export const STORY_DOCS: DocSection[] = [
	{
		title: "Get started",
		order: 1,
		docs: [
			doc(
				"/docs/quickstart",
				"Quickstart",
				"Add your first monitor and get your first alert in five minutes.",
				"Get started",
			),
		],
	},
	{
		title: "Guides",
		order: 2,
		docs: [
			doc(
				"/docs/guides/add-a-monitor",
				"Add a monitor",
				"Watch a website or an API from the regions your visitors are in.",
				"Guides",
				2,
			),
			doc(
				"/docs/guides/choose-who-gets-alerted",
				"Choose who gets alerted",
				"Send each alert to the people who can act on it.",
				"Guides",
				2,
			),
			doc(
				"/docs/guides/monitor-a-cron-job",
				"Monitor a cron job",
				"Find out when a backup, sync or report job stops running, by having the job check in after every run.",
				"Guides",
				2,
			),
			doc(
				"/docs/guides/publish-a-status-page",
				"Publish a status page",
				"Show your visitors what is working, on your own domain.",
				"Guides",
				2,
			),
		],
	},
	{
		title: "Concepts",
		order: 3,
		docs: [
			doc(
				"/docs/concepts/alerts",
				"Alerts",
				"What sends an alert, and what holds one back.",
				"Concepts",
				3,
			),
			doc(
				"/docs/concepts/cron-jobs",
				"Cron jobs",
				"How a schedule, a grace period and a check-in fit together.",
				"Concepts",
				3,
			),
		],
	},
	{
		title: "Troubleshooting",
		order: 5,
		docs: [
			doc(
				"/docs/troubleshooting/alerts-but-site-is-up",
				"I got an alert but my site is up",
				"Why a monitor may see a failure you do not.",
				"Troubleshooting",
				5,
			),
			doc(
				"/docs/troubleshooting/not-receiving-alerts",
				"I'm not receiving alerts",
				"Where an alert can stop on its way to you.",
				"Troubleshooting",
				5,
			),
		],
	},
	{
		title: "API reference",
		order: 6,
		docs: [
			doc(
				"/docs/api/overview",
				"API overview",
				"Manage your monitors from your own code.",
				"API reference",
				6,
			),
			doc(
				"/docs/api/errors",
				"Errors",
				"Every problem the API answers with, and what to do about it.",
				"API reference",
				6,
			),
		],
	},
];

/** Every sample guide, in the order the sidebar lists them. */
export const STORY_DOC_LIST = STORY_DOCS.flatMap((section) => section.docs);

/** What a guide's story changes about the page around it. */
interface DocsPageProps {
	activePath?: string;
	anchors?: TableOfContents.Item[];
	previous?: { title: string; href: string } | null;
	next?: { title: string; href: string } | null;
	section?: string;
	pageEnd?: RemixNode;
	footer?: RemixNode;
	wide?: boolean;
	children: RemixNode;
}

/** A page of the documentation, with the sample guides in its sidebar. */
export function DocsPage(handle: Handle<DocsPageProps>) {
	return () => {
		let { activePath = "/docs", children, ...rest } = handle.props;
		return (
			<DocumentLayout assets={STORY_ASSETS} locale={STORY_LOCALE} analytics={false}>
				<DocsLayout
					{...rest}
					isSignedIn={false}
					activePath={activePath}
					chrome={STORY_CHROME}
					sections={STORY_DOCS}
					labels={buildDocsLabels(STORY_T)}
				>
					{children}
				</DocsLayout>
			</DocumentLayout>
		);
	};
}

/** A guide's Markdown, anchored, painted and drawn as its page draws it. */
export function Guide(handle: Handle<{ source: string }>) {
	return () => {
		let { document } = unwrap(Markdown.parse(handle.props.source, { tags: MARKDOWN_OPTIONS.tags }));
		let painted = unwrap(Markdown.walk(unwrap(Markdown.walk(document, headings())), highlight));
		return (
			<>
				{toRemix(painted, {
					components: docsMarkdownComponents({
						copy: STORY_T("docs.code.copy"),
						copied: STORY_T("docs.code.copied"),
						alerts: {
							note: STORY_T("docs.alerts.note"),
							tip: STORY_T("docs.alerts.tip"),
							important: STORY_T("docs.alerts.important"),
							warning: STORY_T("docs.alerts.warning"),
							caution: STORY_T("docs.alerts.caution"),
						},
						t: STORY_T,
					}),
				})}
			</>
		);
	};
}

type DayStatus = SelectMonitorDailyStats["status"];

/** What days of a service looked like, by how many days ago they were. */
type BadDays = Record<number, DayStatus>;

/** How many of a day's 1440 checks fail on a day of each status. */
const FAILED_CHECKS: Record<DayStatus, number> = { up: 0, degraded: 30, down: 1100 };

/**
 * A service's daily totals for the last `count` days, every check a success except on the days
 * `bad` names by how many days ago they were.
 */
export function days(count = 90, bad: BadDays = {}): SelectMonitorDailyStats[] {
	let keys = lastNDays(count, { timeZone: "UTC", from: new Date(STORY_NOW) }).map((day) => day.key);
	return keys.map((date, index) => {
		let status: DayStatus = bad[count - 1 - index] ?? "up";
		let failed = FAILED_CHECKS[status];
		return {
			id: `stats_${date}`,
			created_at: STORY_NOW,
			monitor_id: "monitor",
			monitor_type: "http",
			date,
			total_checks: 1440,
			successful_checks: 1440 - failed,
			failed_checks: failed,
			avg_response_time_ms: 180,
			max_response_time_ms: 640,
			p95_response_time_ms: 320,
			status,
		};
	});
}

/** A service on the public status page, drawn with a bar of its history. */
export function service(
	id: string,
	name: string,
	status: ServiceStatus,
	history: SelectMonitorDailyStats[],
	kind: "http" | "dns" | "tcp" | "flow" = "http",
): StatusPageOverview["barServices"][number] {
	return { id, name, status, days: history, kind } as StatusPageOverview["barServices"][number];
}

/** The status page of the story team. */
export const STORY_STATUS_PAGE = {
	id: "page_acme",
	created_at: minutesAgo(90 * DAY),
	updated_at: minutesAgo(DAY),
	team_id: STORY_TEAM.id,
	slug: "acme",
	name: "Acme",
	title: "Acme status",
	description: "Live status of the Acme store, its API and the jobs behind them.",
	logo_url: null,
	show_overall_status: true,
};

/** A window of planned work two days ahead, an hour long. */
export function maintenanceWindow(
	row: Partial<SelectMaintenanceWindow> = {},
): SelectMaintenanceWindow {
	return {
		id: "window_database",
		created_at: minutesAgo(3 * DAY),
		updated_at: minutesAgo(3 * DAY),
		team_id: STORY_TEAM.id,
		monitor_type: null,
		monitor_id: null,
		name: "Database upgrade",
		starts_at: minutesAgo(-2 * DAY),
		ends_at: minutesAgo(-2 * DAY - 60),
		ended_early_at: null,
		suppress_alerts: true,
		show_on_status_page: true,
		is_recurring: false,
		recurring_pattern: null,
		...row,
	};
}

/** A free week that started two days ago and has never seen the site down. */
export function trialWatch(row: Partial<SelectTrialWatch> = {}): SelectTrialWatch {
	return {
		id: "watch_shop",
		created_at: minutesAgo(2 * DAY),
		updated_at: minutesAgo(12),
		lead_id: "lead_story",
		url: "https://shop.example.com/",
		normalized_url: "https://shop.example.com/",
		report_token: "story",
		interval_seconds: 3600,
		next_due_at: minutesAgo(-48),
		expires_at: minutesAgo(-5 * DAY),
		converts_until: minutesAgo(-28 * DAY),
		last_status: "up",
		checks_run: 48,
		checks_ok: 48,
		max_response_time_ms: 640,
		change_notified_at: null,
		summary_sent_at: null,
		converted_monitor_id: null,
		converted_at: null,
		...row,
	};
}

/** One check an hour for the last `count` hours, down on the hours `down` lists as hours ago. */
export function trialResults(count: number, down: number[] = []): SelectTrialWatchResult[] {
	return Array.from({ length: count }, (_, hoursAgo) => {
		let failed = down.includes(hoursAgo);
		return {
			id: `result_${hoursAgo}`,
			trial_watch_id: "watch_shop",
			status: failed ? "down" : "up",
			response_time_ms: failed ? null : 160 + ((hoursAgo * 37) % 90),
			checked_at: minutesAgo(12 + hoursAgo * 60),
		};
	});
}
