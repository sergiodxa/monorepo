/**
 * The built-in design of a public status page, which a visitor sees while no theme is on: the
 * team's title and logo, the overall status, planned maintenance with its calendar links, and
 * each service with its recent days. The team's own words show as written, in no other language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { formatDateTime, formatRange } from "@sdxc/dates";
import { CalendarIcon, ClockIcon } from "@sdxc/icons";
import { MicroTime, mf } from "@sdxc/microformats/ui";
import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { dark } from "@sdxc/u/responsive";
import { m, maxIs, mbe, mbs, minIs, p } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { fontSize, overflowWrap, textAlign, textDecoration, weight } from "@sdxc/u/typography";
import { Badge } from "@sdxc/ui";
import { Empty } from "@sdxc/ui/app";

import type { ServiceStatus } from "~/app/services/status-page";
import type { StatusPageOverview } from "~/app/services/status-page-overview";
import type { ThemeVariableInput } from "~/app/services/status-page-theme-variables";
import type { SelectStatusPage } from "~/database/schema";

import { badgeVariant } from "~/resources/components/badge";
import UptimeBar from "~/resources/views/shared/uptime-bar";
import {
	StatusBadge,
	StatusBanner,
	StatusIcon,
} from "~/resources/views/status-pages/status-indicators";
import routes from "~/routes/web";

namespace PublicStatusPage {
	export interface Props {
		page: Pick<
			SelectStatusPage,
			"slug" | "name" | "title" | "description" | "logo_url" | "show_overall_status"
		>;
		overview: StatusPageOverview;
		/** The published windows still ahead, each with its running or next occurrence. */
		maintenance: ThemeVariableInput["maintenance"];
		/** Where the page's calendar can be followed. */
		urls: Pick<ThemeVariableInput["urls"], "feed" | "webcal" | "google">;
		/** The moment the page is read at, which decides whether a window is in progress. */
		now: number;
		/** The moment the page reports as its last update. */
		renderedAt: Date;
		t: Translate;
		locale: string;
	}
}

/** Renders the page's `<main>`, marked up as the entry a feed reader can parse. */
export default function PublicStatusPage(handle: Handle<PublicStatusPage.Props>) {
	return () => {
		let { locale, maintenance, now, overview, page, renderedAt, t, urls } = handle.props;
		let { barServices, cronServices, overallStatus } = overview;
		let { slug } = page;
		let isEmpty = barServices.length === 0 && cronServices.length === 0;

		let bannerLabel: Record<ServiceStatus, string> = {
			operational: t("statusPage.banner.operational"),
			degraded: t("statusPage.banner.degraded"),
			down: t("statusPage.banner.down"),
			unknown: t("statusPage.banner.operational"),
		};
		let statusLabel: Record<ServiceStatus, string> = {
			operational: t("statusPage.status.operational"),
			degraded: t("statusPage.status.degraded"),
			down: t("statusPage.status.down"),
			unknown: t("statusPage.status.unknown"),
		};
		let uptimeBarLabels = {
			daysAgo: t("statusPage.uptimeBar.daysAgo"),
			today: t("statusPage.uptimeBar.today"),
			legend: {
				full: t("statusPage.uptimeBar.legend.full"),
				partial: t("statusPage.uptimeBar.legend.partial"),
				down: t("statusPage.uptimeBar.legend.down"),
				noData: t("statusPage.uptimeBar.legend.noData"),
			},
		};
		let formatUptime = (percentage: string) =>
			t("statusPage.uptimeBar.tooltip.uptime", { percentage });

		return (
			<main mix={[mf("h-entry"), maxIs("640px"), m(0, "auto"), p("40px", "20px")]}>
				<div mix={[mf("e-content")]}>
					<div mix={[vstack({ align: "center", gap: "4px" }), textAlign("center"), mbe("32px")]}>
						{page.logo_url && (
							<img src={page.logo_url} alt={page.name} width={64} height={64} mix={[mbe("12px")]} />
						)}
						<h1 mix={[m(0, 0, "4px", 0), fontSize("1.875rem"), weight(700)]}>
							<a
								href={routes.statusPage.href({ slug })}
								mix={[
									mf("p-name", "u-url", "u-uid"),
									textDecoration("none"),
									fg("neutral.emphasis"),
								]}
							>
								{page.title}
							</a>
						</h1>
						{page.description && (
							<p mix={[fontSize("0.8125rem"), fg("neutral.muted")]}>{page.description}</p>
						)}
					</div>

					{page.show_overall_status && (
						<StatusBanner status={overallStatus}>{bannerLabel[overallStatus]}</StatusBanner>
					)}

					<section mix={[vstack({ gap: "8px" }), mbe("24px")]}>
						<h2 mix={[m(0), fontSize("1.125rem"), weight(600)]}>
							{t("statusPage.maintenance.title")}
						</h2>
						{maintenance.length === 0 ? (
							<p mix={[fontSize("0.8125rem"), fg("neutral.muted")]}>
								{t("statusPage.maintenance.none")}
							</p>
						) : (
							maintenance.map((entry) => (
								<div
									key={entry.window.id}
									mix={[
										vstack({ gap: "4px" }),
										p("12px", "16px"),
										rounded("8px"),
										border({ color: "neutral.border", width: 1 }),
									]}
								>
									<div mix={[hstack({ align: "center", gap: "8px" })]}>
										<CalendarIcon size={16} />
										<strong>{entry.window.name}</strong>
										{entry.next.start <= now && (
											<Badge {...badgeVariant("degraded")}>
												{t("statusPage.maintenance.inProgress")}
											</Badge>
										)}
									</div>
									<p mix={[fontSize("0.8125rem"), fg("neutral.muted")]}>
										{t("statusPage.maintenance.when", {
											range: formatRange(new Date(entry.next.start), new Date(entry.next.end), {
												locale: locale,
												timeZone: "UTC",
												timeStyle: "short",
											}),
										})}
									</p>
									{entry.affected.length > 0 && (
										<p mix={[fontSize("0.8125rem"), fg("neutral.muted")]}>
											{t("statusPage.maintenance.affects", {
												services: entry.affected.join(", "),
											})}
										</p>
									)}
									<a
										href={routes.statusPageMaintenanceEvent.href({
											slug,
											windowId: entry.window.id,
										})}
										download="maintenance.ics"
										mix={[
											fontSize("0.8125rem"),
											fg("brand"),
											textDecoration("none"),
											hover(textDecoration("underline")),
										]}
									>
										{t("statusPage.maintenance.addToCalendar")}
									</a>
								</div>
							))
						)}
						<p mix={[fontSize("0.8125rem"), fg("neutral.muted")]}>
							{t("statusPage.maintenance.subscribe")}{" "}
							<a href={urls.webcal} mix={[fg("brand")]}>
								{t("statusPage.maintenance.subscribeCalendar")}
							</a>{" "}
							·{" "}
							<a href={urls.google} target="_blank" rel="noopener noreferrer" mix={[fg("brand")]}>
								{t("statusPage.maintenance.subscribeGoogle")}
							</a>{" "}
							·{" "}
							<a href={urls.feed} mix={[fg("brand")]}>
								{t("statusPage.maintenance.feedUrl")}
							</a>
						</p>
					</section>

					{isEmpty ? (
						<Empty>
							<Empty.Description>{t("statusPage.empty.description")}</Empty.Description>
						</Empty>
					) : (
						<>
							{barServices.map((service) => (
								<div
									key={`${service.kind}-${service.id}`}
									mix={[
										vstack({ gap: "8px" }),
										p("16px"),
										rounded("8px"),
										border({ color: "neutral.border", width: 1 }),
										raw({ background: "#ffffff" }),
										mbe("12px"),
										dark(bg("neutral.tint")),
									]}
								>
									<div mix={[hstack({ align: "center", gap: "12px" })]}>
										<StatusIcon status={service.status} />
										<strong mix={[minIs(0), overflowWrap("anywhere")]}>{service.name}</strong>
										<StatusBadge status={service.status}>{statusLabel[service.status]}</StatusBadge>
									</div>
									{service.kind === "dns" && (
										<p mix={[fontSize("0.8125rem"), fg("neutral.muted")]}>
											{t("statusPage.dns.coverage")}
										</p>
									)}
									<UptimeBar
										days={service.days}
										labels={uptimeBarLabels}
										formatUptime={formatUptime}
										now={now}
									/>
								</div>
							))}

							{cronServices.length > 0 && (
								<>
									{barServices.length > 0 && (
										<h2 mix={[m(0), mbs("12px"), mbe("8px"), fontSize("1.125rem"), weight(600)]}>
											{t("statusPage.cronJobs.title")}
										</h2>
									)}
									{cronServices.map((service) => (
										<div
											key={service.id}
											mix={[
												vstack({ gap: "8px" }),
												p("16px"),
												rounded("8px"),
												border({ color: "neutral.border", width: 1 }),
												raw({ background: "#ffffff" }),
												mbe("12px"),
												dark(bg("neutral.tint")),
											]}
										>
											<div mix={[hstack({ align: "center", gap: "12px" })]}>
												<StatusIcon status={service.status} />
												<strong mix={[minIs(0), overflowWrap("anywhere")]}>{service.name}</strong>
												<StatusBadge status={service.status}>
													{statusLabel[service.status]}
												</StatusBadge>
											</div>
											<p
												mix={[
													hstack({ align: "center", gap: "4px" }),
													fontSize("0.8125rem"),
													fg("neutral.muted"),
												]}
											>
												<ClockIcon size={12} />
												<span>
													{t("statusPage.cronJobs.schedule")}: <code>{service.cronExpression}</code>
												</span>
											</p>
											<p mix={[fontSize("0.8125rem"), fg("neutral.muted")]}>
												{t("statusPage.cronJobs.lastPing")}:{" "}
												{service.lastPingAt
													? formatDateTime(new Date(service.lastPingAt), {
															locale: locale,
															timeZone: "UTC",
														})
													: t("statusPage.cronJobs.never")}
											</p>
										</div>
									))}
								</>
							)}
						</>
					)}

					<p mix={[mbs("12px"), fontSize("0.8125rem"), fg("neutral.muted")]}>
						<span hidden>
							<MicroTime property="dt-updated" value={renderedAt} />
						</span>
						{t("statusPage.footer.lastUpdated", {
							date: formatDateTime(renderedAt, { locale: locale, timeZone: "UTC" }),
						})}{" "}
						·{" "}
						<a
							href={routes.home.href()}
							mix={[fg("brand"), textDecoration("none"), hover(textDecoration("underline"))]}
						>
							{t("statusPage.footer.poweredBy")}
						</a>
					</p>
				</div>
			</main>
		);
	};
}
