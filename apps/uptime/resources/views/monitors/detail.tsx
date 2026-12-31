/**
 * One HTTP monitor: its figures and its 90-day history, each loaded on its own after the page, then
 * its configuration and its SSL certificate. The page around it names the monitor and holds its
 * actions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { formatDate } from "@sdxc/dates";
import { fg } from "@sdxc/u/color";
import { gap, grid, gridTemplate, hstack, justify, vstack } from "@sdxc/u/layout";
import { bs, m } from "@sdxc/u/size";
import { font, fontSize, overflowWrap, text, weight } from "@sdxc/u/typography";
import { Badge, LinkButton, PropertyList, RelativeTime } from "@sdxc/ui";
import { Skeleton, StatCard } from "@sdxc/ui/app";
import { Frame } from "remix/component";
import { getContext } from "remix/middleware/async-context";

import type { SslStatus } from "~/app/services/ssl-info";
import type { SelectMonitor } from "~/database/schema";
import type { BadgeTone } from "~/resources/components/badge";

import { calculateSslStatus } from "~/app/services/ssl-info";
import { badgeVariant } from "~/resources/components/badge";
import { isLocationHint, LOCATION_HINT_EMOJI } from "~/resources/views/monitors/form";
import routes from "~/routes/web";

/** The request's translator, as every section below receives it. */
export type Intl = ReturnType<typeof getContext>["intl"];

/**
 * A month of checks at the default one-minute interval, standing in for the usage card's real
 * estimate while it loads, so the placeholder's footer wraps like a typical loaded one.
 */
const SKELETON_ESTIMATE = 43_200;

export namespace Section {
	export interface Props {
		title: string;
		/** Drawn at the end of the heading's line, such as the certificate's status badge. */
		aside?: RemixNode;
		children: RemixNode;
	}
}

/** One titled block of the detail page; its heading sits under the page title's level. */
export function Section(handle: Handle<Section.Props>) {
	return () => {
		let { title, aside, children } = handle.props;
		return (
			<section mix={[vstack({ gap: 3, align: "stretch" })]}>
				<div mix={[hstack({ gap: 2, align: "center" }), justify("between")]}>
					<h2 mix={[m(0), text("base"), weight("semibold")]}>{title}</h2>
					{aside}
				</div>
				{children}
			</section>
		);
	};
}

export namespace ConfigurationSection {
	export interface Props {
		monitor: SelectMonitor;
		intl: Intl;
		locale: string;
		now: number | undefined;
	}
}

/**
 * The monitor's configuration as label/value rows: what it checks, how often, what it
 * expects and from where, plus the last check's outcome. A never-checked monitor names
 * that in words instead of leaving the row blank.
 */
export function ConfigurationSection(handle: Handle<ConfigurationSection.Props>) {
	return () => {
		let { monitor, intl, locale, now } = handle.props;
		let t = intl.t;
		let hint = monitor.location_hint;

		return (
			<Section title={t("page.monitorDetail.properties.title")}>
				<PropertyList>
					<PropertyList.Item>
						<PropertyList.Label>{t("page.monitorDetail.properties.url")}</PropertyList.Label>
						<PropertyList.Value>
							<code mix={[font("mono"), fontSize("sm"), overflowWrap("anywhere")]}>
								{monitor.url}
							</code>
						</PropertyList.Value>
					</PropertyList.Item>
					<PropertyList.Item>
						<PropertyList.Label>{t("page.monitorDetail.properties.interval")}</PropertyList.Label>
						<PropertyList.Value>
							{t("page.monitorDetail.properties.intervalValue", {
								minutes: Math.round(monitor.interval_seconds / 60),
							})}
						</PropertyList.Value>
					</PropertyList.Item>
					<PropertyList.Item>
						<PropertyList.Label>
							{t("page.monitorDetail.properties.expectedStatus")}
						</PropertyList.Label>
						<PropertyList.Value>{monitor.expected_status}</PropertyList.Value>
					</PropertyList.Item>
					<PropertyList.Item>
						<PropertyList.Label>{t("page.monitorDetail.properties.region")}</PropertyList.Label>
						<PropertyList.Value>
							{isLocationHint(hint) ? (
								t(`page.createMonitor.form.fields.region.options.${hint}`, {
									emoji: LOCATION_HINT_EMOJI[hint],
								})
							) : (
								<PropertyList.Empty>
									{t("page.monitorDetail.properties.noRegion")}
								</PropertyList.Empty>
							)}
						</PropertyList.Value>
					</PropertyList.Item>
					<PropertyList.Item>
						<PropertyList.Label>
							{t("page.monitorDetail.properties.lastResponse")}
						</PropertyList.Label>
						<PropertyList.Value>
							{monitor.last_response_time_ms === null ? (
								<PropertyList.Empty>{t("page.httpMonitors.table.neverChecked")}</PropertyList.Empty>
							) : (
								new Intl.NumberFormat(locale, {
									style: "unit",
									unit: "millisecond",
									unitDisplay: "narrow",
								}).format(monitor.last_response_time_ms)
							)}
						</PropertyList.Value>
					</PropertyList.Item>
					<PropertyList.Item>
						<PropertyList.Label>
							{t("page.monitorDetail.properties.lastChecked")}
						</PropertyList.Label>
						<PropertyList.Value>
							{monitor.last_checked_at === null ? (
								<PropertyList.Empty>{t("page.httpMonitors.table.neverChecked")}</PropertyList.Empty>
							) : (
								<RelativeTime date={monitor.last_checked_at} locale={locale} now={now} local />
							)}
						</PropertyList.Value>
					</PropertyList.Item>
				</PropertyList>
			</Section>
		);
	};
}

/** The badge tone each certificate classification draws in. */
const SSL_TONE: Record<SslStatus, BadgeTone> = {
	valid: "up",
	expiring: "degraded",
	expired: "down",
	unknown: "neutral",
	error: "neutral",
};

namespace SslSection {
	export interface Props {
		team: { slug: string };
		monitor: SelectMonitor;
		intl: Intl;
		locale: string;
		now: number | undefined;
	}
}

/**
 * Where the section's certificate comes from: a typed date, or the last Certificate
 * Transparency lookup, `pending` until the first one answers.
 */
function certificateSource(monitor: SelectMonitor) {
	if (monitor.ssl_expiry_source === "manual") return "manual";
	return monitor.ssl_transparency_status ?? "pending";
}

/**
 * The SSL certificate section: a "not configured" prompt, or the certificate's expiry,
 * issuer and last lookup as property rows, badged by {@link calculateSslStatus}'s
 * classification. Its configure link leads to the edit page, where the settings live.
 */
function SslSection(handle: Handle<SslSection.Props>) {
	return () => {
		let { team, monitor, intl, locale, now } = handle.props;
		let t = intl.t;
		let editHref = routes.app.team.monitors.edit.href({ team: team.slug, monitorId: monitor.id });
		let configure = (
			<LinkButton href={editHref} variant="outline" color="neutral" size="sm">
				{t("page.monitor.ssl.configure")}
			</LinkButton>
		);

		if (!monitor.ssl_monitoring_enabled) {
			return (
				<Section
					title={t("page.monitor.ssl.title")}
					aside={<Badge {...badgeVariant("neutral")}>{t("page.monitor.ssl.status.unknown")}</Badge>}
				>
					<p mix={[m(0), text("sm"), fg("neutral.muted")]}>{t("page.monitor.ssl.notConfigured")}</p>
					<div>{configure}</div>
				</Section>
			);
		}

		let { status, daysUntilExpiry } = calculateSslStatus(
			monitor.ssl_expires_at,
			monitor.ssl_expiry_warning_days,
			now,
		);

		return (
			<Section
				title={t("page.monitor.ssl.title")}
				aside={
					status === "unknown" ? undefined : (
						<Badge {...badgeVariant(SSL_TONE[status] ?? "neutral")}>
							{t(`page.monitor.ssl.status.${status}`)}
						</Badge>
					)
				}
			>
				<PropertyList>
					<PropertyList.Item>
						<PropertyList.Label>{t("page.monitor.ssl.expiresAt")}</PropertyList.Label>
						<PropertyList.Value>
							{monitor.ssl_expires_at === null ? undefined : (
								<>
									{formatDate(new Date(monitor.ssl_expires_at), { locale, timeZone: "UTC" })}
									{daysUntilExpiry === null ? null : (
										<span mix={[fg("neutral.muted")]}>
											{" · "}
											{t("page.monitor.ssl.expiresIn", { days: daysUntilExpiry })}
										</span>
									)}
								</>
							)}
						</PropertyList.Value>
					</PropertyList.Item>
					<PropertyList.Item>
						<PropertyList.Label>{t("page.monitor.ssl.issuer")}</PropertyList.Label>
						<PropertyList.Value>{monitor.ssl_issuer ?? undefined}</PropertyList.Value>
					</PropertyList.Item>
					<PropertyList.Item>
						<PropertyList.Label>{t("page.monitor.ssl.lastChecked")}</PropertyList.Label>
						<PropertyList.Value>
							{monitor.ssl_last_checked_at === null ? undefined : (
								<RelativeTime date={monitor.ssl_last_checked_at} locale={locale} now={now} local />
							)}
						</PropertyList.Value>
					</PropertyList.Item>
				</PropertyList>
				<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
					{t(`page.monitor.ssl.certificate.${certificateSource(monitor)}`)}
				</p>
				<div>{configure}</div>
			</Section>
		);
	};
}

export namespace MonitorDetailView {
	export interface Props {
		monitor: SelectMonitor;
		team: { slug: string };
		intl: I18n;
		locale: string;
		/** The moment the times and the certificate's days left count from; the clock when unset. */
		now?: number;
	}
}

/** Renders the figures' placeholders and the sections the page already has the data for. */
export default function MonitorDetailView(handle: Handle<MonitorDetailView.Props>) {
	return () => {
		let { monitor, team, intl, locale, now } = handle.props;
		let t = intl.t;
		let params = { team: team.slug, monitorId: monitor.id };

		return (
			<div mix={[vstack({ gap: 8, align: "stretch" })]}>
				<StatCard.Group aria-label={t("page.monitorDetail.statsLabel")}>
					<Frame
						name="monitor-card-usage"
						src={routes.app.team.monitors.cards.usage.href(params)}
						fallback={
							<StatCard.Skeleton
								label={intl.t("page.monitor.stats.monitors.label")}
								delta={false}
								footer={intl.t("page.monitor.stats.monitors.description", {
									estimated: SKELETON_ESTIMATE.toLocaleString(locale),
								})}
							/>
						}
					/>
					<Frame
						name="monitor-card-slowest-result"
						src={routes.app.team.monitors.cards.slowestResult.href(params)}
						fallback={
							<StatCard.Skeleton
								label={intl.t("page.monitor.stats.slowestResult.label")}
								delta={false}
								footer={intl.t("page.monitor.stats.slowestResult.description")}
							/>
						}
					/>
					<Frame
						name="monitor-card-p99-response-time"
						src={routes.app.team.monitors.cards.p99ResponseTime.href(params)}
						fallback={
							<StatCard.Skeleton
								label={intl.t("page.monitor.stats.p99ResponseTime.label")}
								delta={false}
								footer={intl.t("page.monitor.stats.p99ResponseTime.description")}
							/>
						}
					/>
					<Frame
						name="monitor-card-uptime"
						src={routes.app.team.monitors.cards.uptime.href(params)}
						fallback={
							<StatCard.Skeleton
								label={intl.t("page.monitor.stats.uptime.label")}
								delta={false}
								footer={intl.t("page.monitor.stats.uptime.description")}
							/>
						}
					/>
				</StatCard.Group>

				<Section title={t("page.monitorDetail.history.title")}>
					<Frame
						name="monitor-card-uptime-history"
						src={routes.app.team.monitors.cards.uptimeHistory.href(params)}
						fallback={<Skeleton mix={[bs("4.5rem")]} />}
					/>
				</Section>

				<div
					mix={[
						grid(),
						gridTemplate({ columns: "repeat(auto-fit, minmax(min(100%, 20rem), 1fr))" }),
						gap(8),
					]}
				>
					<ConfigurationSection monitor={monitor} intl={intl} locale={locale} now={now} />
					<SslSection team={team} monitor={monitor} intl={intl} locale={locale} now={now} />
				</div>
			</div>
		);
	};
}
