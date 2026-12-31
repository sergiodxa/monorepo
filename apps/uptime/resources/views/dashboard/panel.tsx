/**
 * The dashboard's table of monitors: a tab per type, the control that reloads it on a schedule, and one
 * row per monitor, or what the type is for while the team has none. Each tab and interval is also a
 * link to the whole dashboard, for a browser that runs no scripts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { ActivityIcon, ClockIcon, GlobeIcon, NetworkIcon, PlusIcon } from "@sdxc/icons";
import { justify, shrink } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { LinkButton, Tabs } from "@sdxc/ui";
import { AutoRefresh, Empty, Sparkline, Table } from "@sdxc/ui/app";
import { link } from "remix/component";

import type { MonitorHealth, SparklinePoint } from "~/app/services/analytics";
import type {
	SelectCronJobMonitor,
	SelectDnsMonitor,
	SelectMonitor,
	SelectTcpMonitor,
} from "~/database/schema";

import ClippedText from "~/resources/components/clipped-text";
import RecordName from "~/resources/components/record-name";
import PanelToolbar from "~/resources/views/dashboard/panel-toolbar";
import { hugWhenNarrow, wideOnly } from "~/resources/views/shared/narrow-table";
import routes from "~/routes/web";

/** The monitor types the table shows, in the order of its tabs. */
export const DASHBOARD_TABS = ["http", "dns", "tcp", "cron-jobs"] as const;

/** A monitor type the table can show. */
export type DashboardTab = (typeof DASHBOARD_TABS)[number];

/** The tone a status cell's dot is drawn in. */
type SemanticColor = NonNullable<Table.StatusCellProps["color"]>;

/** Every tab's width, which the line under the chosen one is measured by; four fit on a phone. */
const TAB_SIZE = "min(110px, 21vw)";

/** Seconds between the panel's automatic reloads the menu offers; 0 is off. */
const REFRESH_INTERVALS = [0, 30, 60, 300] as const;

const HEALTH_COLOR: Record<MonitorHealth, SemanticColor> = {
	up: "success",
	degraded: "warning",
	down: "danger",
	pending: "neutral",
};

/** A trend line takes its row's alarm colour only when the row is in trouble. */
const SPARKLINE_TONE: Record<MonitorHealth, Sparkline.Tone> = {
	up: "brand",
	degraded: "warning",
	down: "danger",
	pending: "brand",
};

const DNS_STATUS_COLOR: Record<string, SemanticColor> = {
	ok: "success",
	changed: "warning",
	error: "danger",
};

const TCP_STATUS_COLOR: Record<string, SemanticColor> = {
	up: "success",
	timeout: "warning",
	down: "danger",
};

const CRON_JOB_STATUS_COLOR: Record<string, SemanticColor> = {
	healthy: "success",
	late: "warning",
	missed: "danger",
	new: "neutral",
};

/**
 * Reads an auto-refresh interval from the URL, keeping only the intervals the menu offers,
 * so a hand-edited value turns the reloads off instead of hammering the server.
 *
 * @param value The raw `refresh` search parameter.
 * @returns Seconds between reloads, 0 when off.
 */
export function refreshInterval(value: string | null): number {
	let seconds = Number(value);
	return (REFRESH_INTERVALS as readonly number[]).includes(seconds) ? seconds : 0;
}

/** Appends `refresh` to a URL only while auto-refresh is on, so the default URL stays clean. */
function withRefresh(href: string, refresh: number): string {
	return refresh > 0 ? `${href}${href.includes("?") ? "&" : "?"}refresh=${refresh}` : href;
}

/**
 * The dashboard page showing `tab`, which a tab's link and an interval's menu item lead to
 * when the frame runtime is not there to intercept them.
 */
function dashboardHref(team: string, tab: DashboardTab, refresh: number): string {
	return withRefresh(`${routes.app.team.dashboard.index.href({ team })}?tab=${tab}`, refresh);
}

/**
 * The fragment URL the dashboard's panel frame loads for `tab`, carrying the interval so
 * the panel it returns draws the menu with the same choice.
 *
 * @param team The team's slug.
 * @param tab The monitor type shown.
 * @param refresh Seconds between automatic reloads, 0 when off.
 * @returns The panel's frame `src`.
 */
export function panelSrc(team: string, tab: DashboardTab, refresh: number): string {
	return withRefresh(routes.app.team.dashboard.panel.href({ team, type: tab }), refresh);
}

/** The monitors each tab lists, with what the table needs beyond the stored rows. */
type PanelData =
	| { tab: "http"; httpRows: HttpRow[] }
	| { tab: "dns"; dnsMonitors: SelectDnsMonitor[] }
	| { tab: "tcp"; tcpMonitors: SelectTcpMonitor[] }
	| { tab: "cron-jobs"; cronJobRows: CronJobRow[] };

/** The auto-refresh menu's choices, each named in the viewer's language. */
function refreshOptions(intl: I18n, locale: string): { value: number; label: string }[] {
	let format = (value: number, unit: string) =>
		new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "narrow" }).format(value);

	return REFRESH_INTERVALS.map((value) => {
		if (value === 0) return { value, label: intl.t("page.dashboard.panel.autoRefresh.off") };
		if (value < 60) return { value, label: format(value, "second") };
		return { value, label: format(value / 60, "minute") };
	});
}

namespace DashboardPanel {
	interface Common {
		team: { slug: string };
		/** Seconds between automatic reloads, 0 when off. */
		refresh: number;
		intl: I18n;
		locale: string;
		/** The request's time, so every "2m ago" in the table counts from the same instant. */
		now: number;
	}

	export type Props = Common & PanelData;
}

/**
 * Renders the tab bar plus the table for whichever tab {@link DashboardPanel.Props.tab}
 * names, under a toolbar holding the type tabs and the auto-refresh control that reloads this
 * panel's frame.
 */
export default function DashboardPanel(handle: Handle<DashboardPanel.Props>) {
	return () => {
		let props = handle.props;
		let { intl, locale, now, refresh, team } = props;
		let { slug } = team;
		let tabLabels: Record<DashboardTab, string> = {
			http: intl.t("page.dashboard.tabs.http"),
			dns: intl.t("page.dashboard.tabs.dns"),
			tcp: intl.t("page.dashboard.tabs.tcp"),
			"cron-jobs": intl.t("page.dashboard.tabs.cronJobs"),
		};
		let options = refreshOptions(intl, locale);
		let refreshLabel = intl.t("page.dashboard.panel.autoRefresh.trigger");

		return (
			<>
				{DASHBOARD_TABS.filter((tab) => tab !== props.tab).map((tab) => (
					<link key={tab} rel="prefetch" as="fetch" href={panelSrc(slug, tab, refresh)} />
				))}

				<PanelToolbar
					tabs={
						<Tabs>
							<Tabs.List
								aria-label={intl.t("page.dashboard.panel.tabsLabel")}
								activeIndex={DASHBOARD_TABS.findIndex((tab) => tab === props.tab)}
								tabSize={TAB_SIZE}
							>
								{DASHBOARD_TABS.map((tab) => {
									let href = dashboardHref(slug, tab, refresh);

									return (
										<Tabs.Tab
											key={tab}
											href={href}
											aria-selected={tab === props.tab}
											aria-controls="dashboard-panel-content"
											tabIndex={tab === props.tab ? 0 : -1}
											mix={[
												is(TAB_SIZE),
												shrink(0),
												justify("center"),
												link(href, {
													target: "dashboard-panel",
													src: panelSrc(slug, tab, refresh),
												}),
											]}
										>
											{tabLabels[tab]}
										</Tabs.Tab>
									);
								})}
							</Tabs.List>
						</Tabs>
					}
					refresh={
						<AutoRefresh
							id="dashboard-panel-refresh"
							value={refresh}
							hrefFor={(seconds) => dashboardHref(slug, props.tab, seconds)}
							frame="dashboard-panel"
							locale={locale}
						>
							<AutoRefresh.Trigger>
								{refreshLabel}
								<AutoRefresh.Value>
									{options.find((option) => option.value === refresh)?.label ?? ""}
								</AutoRefresh.Value>
							</AutoRefresh.Trigger>
							<AutoRefresh.Menu aria-label={refreshLabel}>
								{options.map((option) => (
									<AutoRefresh.Option value={option.value}>{option.label}</AutoRefresh.Option>
								))}
							</AutoRefresh.Menu>
							<AutoRefresh.Status label={intl.t("page.dashboard.panel.autoRefresh.updated")} />
						</AutoRefresh>
					}
				/>

				<div
					id="dashboard-panel-content"
					role="tabpanel"
					aria-label={intl.t("page.dashboard.panel.tabPanelLabel", { tab: tabLabels[props.tab] })}
				>
					{props.tab === "http" && (
						<HttpTable
							team={team}
							rows={props.httpRows}
							copy={httpCopy(intl)}
							locale={locale}
							now={now}
						/>
					)}
					{props.tab === "dns" && (
						<DnsTable
							team={team}
							monitors={props.dnsMonitors}
							copy={dnsCopy(intl)}
							locale={locale}
							now={now}
						/>
					)}
					{props.tab === "tcp" && (
						<TcpTable
							team={team}
							monitors={props.tcpMonitors}
							copy={tcpCopy(intl)}
							locale={locale}
							now={now}
						/>
					)}
					{props.tab === "cron-jobs" && (
						<CronJobsTable
							team={team}
							rows={props.cronJobRows}
							copy={cronJobsCopy(intl)}
							locale={locale}
							now={now}
						/>
					)}
				</div>
			</>
		);
	};
}

/** The HTTP table's texts in the viewer's language. */
function httpCopy(intl: I18n): HttpTable.Copy {
	return {
		emptyTitle: intl.t("page.dashboard.empty.title"),
		emptyDescription: intl.t("page.dashboard.empty.description"),
		emptyCta: intl.t("page.dashboard.empty.cta"),
		tableLabel: intl.t("page.dashboard.table.label"),
		columns: {
			name: intl.t("page.dashboard.table.columns.name"),
			status: intl.t("page.dashboard.table.columns.status"),
			responseTime: intl.t("page.dashboard.panel.columns.responseTime"),
			latencyChart: intl.t("page.dashboard.table.columns.latencyChart"),
			lastChecked: intl.t("page.dashboard.panel.columns.lastChecked"),
		},
		statusLabels: {
			up: intl.t("page.dashboard.table.status.up"),
			degraded: intl.t("page.dashboard.table.status.degraded"),
			down: intl.t("page.dashboard.table.status.down"),
			pending: intl.t("page.dashboard.table.status.unknown"),
		},
		latencyTrend: (name) => intl.t("page.dashboard.panel.latencyTrend", { name }),
	};
}

/** The DNS table's texts in the viewer's language. */
function dnsCopy(intl: I18n): DnsTable.Copy {
	return {
		emptyTitle: intl.t("page.dnsMonitors.empty.title"),
		emptyDescription: intl.t("page.dnsMonitors.empty.description"),
		emptyCta: intl.t("page.dnsMonitors.empty.cta"),
		tableLabel: intl.t("page.dnsMonitors.table.label"),
		columns: {
			name: intl.t("page.dnsMonitors.table.columns.name"),
			domain: intl.t("page.dnsMonitors.table.columns.domain"),
			status: intl.t("page.dnsMonitors.table.columns.status"),
			lastChecked: intl.t("page.dashboard.panel.columns.lastChecked"),
		},
		statusLabels: {
			ok: intl.t("page.dashboard.panel.dnsStatus.ok"),
			changed: intl.t("page.dashboard.panel.dnsStatus.changed"),
			error: intl.t("page.dashboard.panel.dnsStatus.error"),
		},
		notChecked: intl.t("page.dnsMonitors.table.notChecked"),
	};
}

/** The TCP table's texts in the viewer's language. */
function tcpCopy(intl: I18n): TcpTable.Copy {
	return {
		emptyTitle: intl.t("page.tcpMonitors.empty.title"),
		emptyDescription: intl.t("page.tcpMonitors.empty.description"),
		emptyCta: intl.t("page.tcpMonitors.empty.cta"),
		tableLabel: intl.t("page.tcpMonitors.table.label"),
		columns: {
			name: intl.t("page.tcpMonitors.table.columns.name"),
			endpoint: intl.t("page.tcpMonitors.table.columns.endpoint"),
			status: intl.t("page.tcpMonitors.table.columns.status"),
			responseTime: intl.t("page.dashboard.panel.columns.responseTime"),
			lastChecked: intl.t("page.dashboard.panel.columns.lastChecked"),
		},
		statusLabels: {
			up: intl.t("page.tcpMonitors.table.status.up"),
			down: intl.t("page.tcpMonitors.table.status.down"),
			timeout: intl.t("page.tcpMonitors.table.status.timeout"),
			pending: intl.t("page.tcpMonitors.table.status.pending"),
		},
	};
}

/** The cron job table's texts in the viewer's language. */
function cronJobsCopy(intl: I18n): CronJobsTable.Copy {
	return {
		emptyTitle: intl.t("page.cronJobs.empty.title"),
		emptyDescription: intl.t("page.cronJobs.empty.description"),
		emptyCta: intl.t("page.cronJobs.empty.cta"),
		tableLabel: intl.t("page.cronJobs.table.label"),
		columns: {
			name: intl.t("page.cronJobs.table.columns.name"),
			schedule: intl.t("page.cronJobs.table.columns.schedule"),
			status: intl.t("page.cronJobs.table.columns.status"),
			lastPing: intl.t("page.dashboard.panel.columns.lastPing"),
		},
		statusLabels: {
			healthy: intl.t("page.cronJobs.table.status.healthy"),
			late: intl.t("page.cronJobs.table.status.late"),
			missed: intl.t("page.cronJobs.table.status.missed"),
			new: intl.t("page.cronJobs.table.status.new"),
		},
	};
}

/** The copy every type's first-run state shows. */
interface EmptyCopy {
	emptyTitle: string;
	emptyDescription: string;
	emptyCta: string;
}

namespace FirstRun {
	export interface Props {
		icon: RemixNode;
		href: string;
		copy: EmptyCopy;
	}
}

/** A type with no monitors yet: what the table will hold and the one action that fills it. */
function FirstRun(handle: Handle<FirstRun.Props>) {
	return () => {
		let { icon, href, copy } = handle.props;

		return (
			<Empty kind="first-run">
				<Empty.Icon>{icon}</Empty.Icon>
				<Empty.Title>{copy.emptyTitle}</Empty.Title>
				<Empty.Description>{copy.emptyDescription}</Empty.Description>
				<Empty.Action>
					<LinkButton href={href}>
						<PlusIcon size={20} strokeWidth={1.5} />
						{copy.emptyCta}
					</LinkButton>
				</Empty.Action>
			</Empty>
		);
	};
}

/** Formats milliseconds the way every response-time cell in the panel reads. */
const MILLISECONDS: Intl.NumberFormatOptions = {
	style: "unit",
	unit: "millisecond",
	maximumFractionDigits: 0,
};

/** One HTTP monitor with the health and latency points the analytics store holds for it. */
export interface HttpRow {
	monitor: SelectMonitor;
	health: MonitorHealth;
	sparklinePoints: SparklinePoint[];
}

namespace HttpTable {
	export interface Copy extends EmptyCopy {
		tableLabel: string;
		columns: {
			name: string;
			status: string;
			responseTime: string;
			latencyChart: string;
			lastChecked: string;
		};
		statusLabels: Record<MonitorHealth, string>;
		/** Names one row's trend for assistive tech, with the monitor's name filled in. */
		latencyTrend: (name: string) => string;
	}

	export interface Props {
		team: { slug: string };
		rows: HttpRow[];
		copy: Copy;
		locale: string;
		now: number;
	}
}

function HttpTable(handle: Handle<HttpTable.Props>) {
	return () => {
		let { team, rows, copy, locale, now } = handle.props;

		if (rows.length === 0) {
			return (
				<FirstRun
					icon={<ActivityIcon size={24} strokeWidth={1.5} />}
					href={routes.app.team.monitors.new.href({ team: team.slug })}
					copy={copy}
				/>
			);
		}

		return (
			<Table.Container>
				<Table aria-label={copy.tableLabel}>
					<Table.Header>
						<Table.Row>
							<Table.Column>{copy.columns.name}</Table.Column>
							<Table.Column mix={[hugWhenNarrow()]}>{copy.columns.status}</Table.Column>
							<Table.Column numeric mix={[wideOnly()]}>
								{copy.columns.responseTime}
							</Table.Column>
							<Table.Column mix={[wideOnly()]}>{copy.columns.latencyChart}</Table.Column>
							<Table.Column mix={[wideOnly()]}>{copy.columns.lastChecked}</Table.Column>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{rows.map(({ monitor, health, sparklinePoints }) => (
							<Table.Row key={monitor.id}>
								<Table.Cell>
									<Table.RowLink
										href={routes.app.team.monitors.show.href({
											team: team.slug,
											monitorId: monitor.id,
										})}
									>
										<RecordName text={monitor.name} />
									</Table.RowLink>
								</Table.Cell>
								<Table.StatusCell mix={[hugWhenNarrow()]} color={HEALTH_COLOR[health]}>
									{copy.statusLabels[health]}
								</Table.StatusCell>
								<Table.NumberCell
									mix={[wideOnly()]}
									value={monitor.last_response_time_ms}
									locale={locale}
									format={MILLISECONDS}
								/>
								<Table.Cell mix={[is("8rem"), wideOnly()]}>
									<Sparkline
										values={sparklinePoints.map((point) => point.responseTimeMs)}
										label={copy.latencyTrend(monitor.name)}
										tone={SPARKLINE_TONE[health]}
									/>
								</Table.Cell>
								<Table.DateCell
									mix={[wideOnly()]}
									date={monitor.last_checked_at}
									now={now}
									locale={locale}
									local
								/>
							</Table.Row>
						))}
					</Table.Body>
				</Table>
			</Table.Container>
		);
	};
}

namespace DnsTable {
	export interface Copy extends EmptyCopy {
		tableLabel: string;
		columns: { name: string; domain: string; status: string; lastChecked: string };
		statusLabels: Record<string, string>;
		notChecked: string;
	}

	export interface Props {
		team: { slug: string };
		monitors: SelectDnsMonitor[];
		copy: Copy;
		locale: string;
		now: number;
	}
}

/**
 * A DNS monitor is a whole domain, so a row here names the domain and its last outcome
 * only: record counts are a second query this glance-only tab skips, owned instead by
 * the list page and the monitor's own page.
 */
function DnsTable(handle: Handle<DnsTable.Props>) {
	return () => {
		let { team, monitors, copy, locale, now } = handle.props;

		if (monitors.length === 0) {
			return (
				<FirstRun
					icon={<GlobeIcon size={24} strokeWidth={1.5} />}
					href={routes.app.team.dnsMonitors.new.href({ team: team.slug })}
					copy={copy}
				/>
			);
		}

		return (
			<Table.Container>
				<Table aria-label={copy.tableLabel}>
					<Table.Header>
						<Table.Row>
							<Table.Column>{copy.columns.name}</Table.Column>
							<Table.Column mix={[wideOnly()]}>{copy.columns.domain}</Table.Column>
							<Table.Column mix={[hugWhenNarrow()]}>{copy.columns.status}</Table.Column>
							<Table.Column mix={[wideOnly()]}>{copy.columns.lastChecked}</Table.Column>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{monitors.map((monitor) => (
							<Table.Row key={monitor.id}>
								<Table.Cell>
									<Table.RowLink
										href={routes.app.team.dnsMonitors.show.href({
											team: team.slug,
											monitorId: monitor.id,
										})}
									>
										<RecordName text={monitor.name} />
									</Table.RowLink>
								</Table.Cell>
								<Table.Cell mix={[wideOnly()]}>
									<code>
										<ClippedText text={monitor.domain} />
									</code>
								</Table.Cell>
								<Table.StatusCell
									mix={[hugWhenNarrow()]}
									color={DNS_STATUS_COLOR[monitor.last_status ?? ""] ?? "neutral"}
								>
									{monitor.last_status === null
										? copy.notChecked
										: (copy.statusLabels[monitor.last_status] ?? monitor.last_status)}
								</Table.StatusCell>
								<Table.DateCell
									mix={[wideOnly()]}
									date={monitor.last_checked_at}
									now={now}
									locale={locale}
									local
								/>
							</Table.Row>
						))}
					</Table.Body>
				</Table>
			</Table.Container>
		);
	};
}

namespace TcpTable {
	export interface Copy extends EmptyCopy {
		tableLabel: string;
		columns: {
			name: string;
			endpoint: string;
			status: string;
			responseTime: string;
			lastChecked: string;
		};
		statusLabels: Record<string, string>;
	}

	export interface Props {
		team: { slug: string };
		monitors: SelectTcpMonitor[];
		copy: Copy;
		locale: string;
		now: number;
	}
}

function TcpTable(handle: Handle<TcpTable.Props>) {
	return () => {
		let { team, monitors, copy, locale, now } = handle.props;

		if (monitors.length === 0) {
			return (
				<FirstRun
					icon={<NetworkIcon size={24} strokeWidth={1.5} />}
					href={routes.app.team.tcpMonitors.new.href({ team: team.slug })}
					copy={copy}
				/>
			);
		}

		return (
			<Table.Container>
				<Table aria-label={copy.tableLabel}>
					<Table.Header>
						<Table.Row>
							<Table.Column>{copy.columns.name}</Table.Column>
							<Table.Column mix={[wideOnly()]}>{copy.columns.endpoint}</Table.Column>
							<Table.Column mix={[hugWhenNarrow()]}>{copy.columns.status}</Table.Column>
							<Table.Column numeric mix={[wideOnly()]}>
								{copy.columns.responseTime}
							</Table.Column>
							<Table.Column mix={[wideOnly()]}>{copy.columns.lastChecked}</Table.Column>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{monitors.map((monitor) => (
							<Table.Row key={monitor.id}>
								<Table.Cell>
									<Table.RowLink
										href={routes.app.team.tcpMonitors.show.href({
											team: team.slug,
											monitorId: monitor.id,
										})}
									>
										<RecordName text={monitor.name} />
									</Table.RowLink>
								</Table.Cell>
								<Table.Cell mix={[wideOnly()]}>
									<code>
										<ClippedText text={`${monitor.host}:${monitor.port}`} />
									</code>
								</Table.Cell>
								<Table.StatusCell
									mix={[hugWhenNarrow()]}
									color={TCP_STATUS_COLOR[monitor.last_status ?? ""] ?? "neutral"}
								>
									{copy.statusLabels[monitor.last_status ?? "pending"] ?? monitor.last_status}
								</Table.StatusCell>
								<Table.NumberCell
									mix={[wideOnly()]}
									value={monitor.last_response_time_ms}
									locale={locale}
									format={MILLISECONDS}
								/>
								<Table.DateCell
									mix={[wideOnly()]}
									date={monitor.last_checked_at}
									now={now}
									locale={locale}
									local
								/>
							</Table.Row>
						))}
					</Table.Body>
				</Table>
			</Table.Container>
		);
	};
}

/**
 * A cron-job monitor together with its schedule already described in the viewer's
 * language, built by the controller since the tables here render with no request
 * context to build the sentence themselves.
 */
export interface CronJobRow {
	monitor: SelectCronJobMonitor;
	schedule: string;
}

namespace CronJobsTable {
	export interface Copy extends EmptyCopy {
		tableLabel: string;
		columns: { name: string; schedule: string; status: string; lastPing: string };
		statusLabels: Record<string, string>;
	}

	export interface Props {
		team: { slug: string };
		rows: CronJobRow[];
		copy: Copy;
		locale: string;
		now: number;
	}
}

function CronJobsTable(handle: Handle<CronJobsTable.Props>) {
	return () => {
		let { team, rows, copy, locale, now } = handle.props;

		if (rows.length === 0) {
			return (
				<FirstRun
					icon={<ClockIcon size={24} strokeWidth={1.5} />}
					href={routes.app.team.cronJobs.new.href({ team: team.slug })}
					copy={copy}
				/>
			);
		}

		return (
			<Table.Container>
				<Table aria-label={copy.tableLabel}>
					<Table.Header>
						<Table.Row>
							<Table.Column>{copy.columns.name}</Table.Column>
							<Table.Column mix={[wideOnly()]}>{copy.columns.schedule}</Table.Column>
							<Table.Column mix={[hugWhenNarrow()]}>{copy.columns.status}</Table.Column>
							<Table.Column mix={[wideOnly()]}>{copy.columns.lastPing}</Table.Column>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{rows.map(({ monitor, schedule }) => (
							<Table.Row key={monitor.id}>
								<Table.Cell>
									<Table.RowLink
										href={routes.app.team.cronJobs.show.href({
											team: team.slug,
											monitorId: monitor.id,
										})}
									>
										<RecordName text={monitor.name} />
									</Table.RowLink>
								</Table.Cell>
								<Table.Cell mix={[wideOnly()]}>{schedule}</Table.Cell>
								<Table.StatusCell
									mix={[hugWhenNarrow()]}
									color={CRON_JOB_STATUS_COLOR[monitor.status] ?? "neutral"}
								>
									{copy.statusLabels[monitor.status] ?? monitor.status}
								</Table.StatusCell>
								<Table.DateCell
									mix={[wideOnly()]}
									date={monitor.last_ping_at}
									now={now}
									locale={locale}
									local
								/>
							</Table.Row>
						))}
					</Table.Body>
				</Table>
			</Table.Container>
		);
	};
}
