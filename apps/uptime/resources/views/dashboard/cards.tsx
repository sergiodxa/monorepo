/**
 * The figures at the top of the dashboard: how many monitors of each type there are and how they are
 * doing, the month's usage, the team's uptime, and its slowest endpoint. Each one is a card that loads
 * on its own, so each says by itself when what it counts could not be read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Trans } from "@sdxc/i18n/ui";
import { PlusIcon } from "@sdxc/icons";
import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { flex, flexWrap, gap, inlineFlex, items, justify, shrink } from "@sdxc/u/layout";
import { bs, is } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { StatusDot } from "@sdxc/ui";
import { StatCard } from "@sdxc/ui/app";

import routes from "~/routes/web";

/** The role a state reads in: healthy, needs a look, or broken. */
type Tone = "success" | "warning" | "danger";

namespace CountCard {
	export interface Props {
		label: string;
		total: number;
		/** Where this type's creation form lives, with the link's accessible name. */
		create: { href: string; label: string };
		/**
		 * Every state the card tracks, in the order they read, each with the count that
		 * decides whether it is drawn at all and the already-translated text naming it.
		 */
		states: Array<{ count: number; tone: Tone; label: string }>;
	}
}

/**
 * One monitor type's count: the total, a create link on the label's line, and a footer of
 * status dots reading "<count> <state>" for each state with a nonzero count, so a card never
 * states a fact about nothing like "0 error".
 */
function CountCard(handle: Handle<CountCard.Props>) {
	return () => {
		let { label, total, create, states } = handle.props;
		let shown = states.filter((state) => state.count > 0);

		return (
			<StatCard>
				<StatCard.Label mix={[flex(), items("center"), justify("between"), gap("8px")]}>
					<span>{label}</span>
					<a
						href={create.href}
						aria-label={create.label}
						title={create.label}
						mix={[
							inlineFlex(),
							items("center"),
							justify("center"),
							is("28px"),
							bs("28px"),
							shrink(),
							rounded(),
							fg("neutral.muted"),
							hover([bg("neutral.bg-tint-hover"), fg("neutral.emphasis")]),
						]}
					>
						<PlusIcon size={16} strokeWidth={1.5} />
					</a>
				</StatCard.Label>
				<StatCard.Value>{total}</StatCard.Value>
				{shown.length > 0 && (
					<StatCard.Footer mix={[flex(), flexWrap(), items("center"), gap("4px", "12px")]}>
						{shown.map((state) => (
							<StatusDot key={state.label} color={state.tone}>
								{state.label}
							</StatusDot>
						))}
					</StatCard.Footer>
				)}
			</StatCard>
		);
	};
}

export namespace HttpCountCard {
	export interface Props {
		counts: { total: number; up: number; down: number };
		team: { slug: string };
		intl: I18n;
	}
}

/** Counts the team's HTTP monitors that answer and that are down. */
export function HttpCountCard(handle: Handle<HttpCountCard.Props>) {
	return () => {
		let { counts, team, intl } = handle.props;

		return (
			<CountCard
				label={intl.t("page.dashboard.stats.httpMonitors.label")}
				total={counts.total}
				create={{
					href: routes.app.team.monitors.new.href({ team: team.slug }),
					label: intl.t("page.dashboard.stats.httpMonitors.create"),
				}}
				states={[
					{
						count: counts.up,
						tone: "success",
						label: intl.t("page.dashboard.stats.httpMonitors.breakdown.up", {
							up: counts.up,
						}),
					},
					{
						count: counts.down,
						tone: "danger",
						label: intl.t("page.dashboard.stats.httpMonitors.breakdown.down", {
							down: counts.down,
						}),
					},
				]}
			/>
		);
	};
}

export namespace DnsCountCard {
	export interface Props {
		counts: { total: number; ok: number; changed: number; error: number };
		team: { slug: string };
		intl: I18n;
	}
}

/** Counts the team's DNS monitors by what the last sweep of each domain found. */
export function DnsCountCard(handle: Handle<DnsCountCard.Props>) {
	return () => {
		let { counts, team, intl } = handle.props;

		return (
			<CountCard
				label={intl.t("page.dashboard.stats.dnsMonitors.label")}
				total={counts.total}
				create={{
					href: routes.app.team.dnsMonitors.new.href({ team: team.slug }),
					label: intl.t("page.dashboard.stats.dnsMonitors.create"),
				}}
				states={[
					{
						count: counts.ok,
						tone: "success",
						label: intl.t("page.dashboard.stats.dnsMonitors.breakdown.ok", {
							ok: counts.ok,
						}),
					},
					{
						count: counts.changed,
						tone: "warning",
						label: intl.t("page.dashboard.stats.dnsMonitors.breakdown.changed", {
							changed: counts.changed,
						}),
					},
					{
						count: counts.error,
						tone: "danger",
						label: intl.t("page.dashboard.stats.dnsMonitors.breakdown.error", {
							error: counts.error,
						}),
					},
				]}
			/>
		);
	};
}

export namespace TcpCountCard {
	export interface Props {
		counts: { total: number; up: number; down: number };
		team: { slug: string };
		intl: I18n;
	}
}

/** Counts the team's TCP monitors that connect and that do not, a timeout included. */
export function TcpCountCard(handle: Handle<TcpCountCard.Props>) {
	return () => {
		let { counts, team, intl } = handle.props;

		return (
			<CountCard
				label={intl.t("page.dashboard.stats.tcpMonitors.label")}
				total={counts.total}
				create={{
					href: routes.app.team.tcpMonitors.new.href({ team: team.slug }),
					label: intl.t("page.dashboard.stats.tcpMonitors.create"),
				}}
				states={[
					{
						count: counts.up,
						tone: "success",
						label: intl.t("page.dashboard.stats.tcpMonitors.breakdown.up", {
							up: counts.up,
						}),
					},
					{
						count: counts.down,
						tone: "danger",
						label: intl.t("page.dashboard.stats.tcpMonitors.breakdown.down", {
							down: counts.down,
						}),
					},
				]}
			/>
		);
	};
}

export namespace FlowCountCard {
	export interface Props {
		counts: { total: number; up: number; down: number; error: number };
		team: { slug: string };
		intl: I18n;
	}
}

/**
 * Counts the team's flow monitors. A flow the app could not run is a warning of its own, which keeps
 * the failures to the ones that are the team's.
 */
export function FlowCountCard(handle: Handle<FlowCountCard.Props>) {
	return () => {
		let { counts, team, intl } = handle.props;

		return (
			<CountCard
				label={intl.t("page.dashboard.stats.flowMonitors.label")}
				total={counts.total}
				create={{
					href: routes.app.team.flowMonitors.new.href({ team: team.slug }),
					label: intl.t("page.dashboard.stats.flowMonitors.create"),
				}}
				states={[
					{
						count: counts.up,
						tone: "success",
						label: intl.t("page.dashboard.stats.flowMonitors.breakdown.up", {
							up: counts.up,
						}),
					},
					{
						count: counts.down,
						tone: "danger",
						label: intl.t("page.dashboard.stats.flowMonitors.breakdown.down", {
							down: counts.down,
						}),
					},
					{
						count: counts.error,
						tone: "warning",
						label: intl.t("page.dashboard.stats.flowMonitors.breakdown.error", {
							error: counts.error,
						}),
					},
				]}
			/>
		);
	};
}

export namespace CronJobCountCard {
	export interface Props {
		counts: { total: number; healthy: number; late: number; missed: number };
		team: { slug: string };
		intl: I18n;
	}
}

/** Counts the team's cron jobs by whether each one reported on time. */
export function CronJobCountCard(handle: Handle<CronJobCountCard.Props>) {
	return () => {
		let { counts, team, intl } = handle.props;

		return (
			<CountCard
				label={intl.t("page.dashboard.stats.cronJobs.label")}
				total={counts.total}
				create={{
					href: routes.app.team.cronJobs.new.href({ team: team.slug }),
					label: intl.t("page.dashboard.stats.cronJobs.create"),
				}}
				states={[
					{
						count: counts.healthy,
						tone: "success",
						label: intl.t("page.dashboard.stats.cronJobs.breakdown.healthy", {
							healthy: counts.healthy,
						}),
					},
					{
						count: counts.late,
						tone: "warning",
						label: intl.t("page.dashboard.stats.cronJobs.breakdown.late", {
							late: counts.late,
						}),
					},
					{
						count: counts.missed,
						tone: "danger",
						label: intl.t("page.dashboard.stats.cronJobs.breakdown.missed", {
							missed: counts.missed,
						}),
					},
				]}
			/>
		);
	};
}

export namespace UsageCard {
	export interface Props {
		/** Pings the team has used this month; null when they could not be read. */
		consumed: number | null;
		/** Pings its monitors would use in the whole month; null when they could not be read. */
		estimated: number | null;
		intl: I18n;
		locale: string;
	}
}

/** The month's usage against its estimate. Either one may be missing without taking the other away. */
export function UsageCard(handle: Handle<UsageCard.Props>) {
	return () => {
		let { consumed, estimated, intl, locale } = handle.props;
		let number = new Intl.NumberFormat(locale);

		if (consumed === null && estimated === null) {
			return (
				<UnavailableCard
					label={intl.t("page.dashboard.stats.monitors.label")}
					message={intl.t("page.dashboard.error.card.description")}
				/>
			);
		}

		return (
			<StatCard>
				<StatCard.Label>{intl.t("page.dashboard.stats.monitors.label")}</StatCard.Label>
				<StatCard.Value>{consumed === null ? "—" : number.format(consumed)}</StatCard.Value>
				<StatCard.Footer>
					{estimated === null
						? intl.t("page.dashboard.stats.monitors.unavailable")
						: intl.t("page.dashboard.stats.monitors.description", {
								estimated: number.format(estimated),
							})}
				</StatCard.Footer>
			</StatCard>
		);
	};
}

export namespace UptimeCard {
	export interface Props {
		/** The share of checks that passed, 0 to 100, or null before the first check. */
		percent: number | null;
		/** Set when the checks could not be read, which the card says in place of a figure. */
		failed?: boolean;
		intl: I18n;
	}
}

/** The share of the team's HTTP checks that passed. */
export function UptimeCard(handle: Handle<UptimeCard.Props>) {
	return () => {
		let { percent, failed, intl } = handle.props;
		let label = intl.t("page.dashboard.stats.uptime.label");

		if (failed) {
			return (
				<UnavailableCard label={label} message={intl.t("page.dashboard.error.analytics.message")} />
			);
		}

		return (
			<StatCard>
				<StatCard.Label>{label}</StatCard.Label>
				<StatCard.Value>{percent === null ? "—" : `${percent}%`}</StatCard.Value>
				<StatCard.Footer>{intl.t("page.dashboard.stats.uptime.description")}</StatCard.Footer>
			</StatCard>
		);
	};
}

export namespace SlowestEndpointCard {
	export interface Props {
		/** The slowest monitor's name; null when nothing was checked, or it was deleted since. */
		name: string | null;
		/** Its slowest answer in the last day; null when nothing was checked. */
		responseTimeMs: number | null;
		/** Set when the checks could not be read, which the card says in place of a figure. */
		failed?: boolean;
		intl: I18n;
	}
}

/** The endpoint that took the longest to answer in the last day. */
export function SlowestEndpointCard(handle: Handle<SlowestEndpointCard.Props>) {
	return () => {
		let { name, responseTimeMs, failed, intl } = handle.props;

		if (failed) {
			return (
				<UnavailableCard
					label={intl.t("page.dashboard.stats.slowestEndpoint.label.noData")}
					message={intl.t("page.dashboard.error.analytics.message")}
				/>
			);
		}

		return (
			<StatCard>
				<StatCard.Label>
					{name ? (
						<Trans
							intl={intl}
							i18nKey="page.dashboard.stats.slowestEndpoint.label.default"
							values={{ name }}
							components={{ em: <em /> }}
						/>
					) : (
						intl.t("page.dashboard.stats.slowestEndpoint.label.noData")
					)}
				</StatCard.Label>
				<StatCard.Value>
					{responseTimeMs === null
						? intl.t("page.dashboard.stats.slowestEndpoint.value.noData")
						: `${responseTimeMs}ms`}
				</StatCard.Value>
				<StatCard.Footer>
					{intl.t("page.dashboard.stats.slowestEndpoint.description")}
				</StatCard.Footer>
			</StatCard>
		);
	};
}

namespace UnavailableCard {
	export interface Props {
		label: string;
		message: string;
	}
}

/** A figure that could not be read: a dash, and why, announced once it is on the page. */
function UnavailableCard(handle: Handle<UnavailableCard.Props>) {
	return () => (
		<StatCard>
			<StatCard.Label>{handle.props.label}</StatCard.Label>
			<StatCard.Value>—</StatCard.Value>
			<StatCard.Footer role="status">{handle.props.message}</StatCard.Footer>
		</StatCard>
	);
}
