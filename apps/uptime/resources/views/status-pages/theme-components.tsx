/**
 * The elements a status page theme may place, each a built-in status page piece with the
 * attribute schema its values must meet. Saving a theme checks literal attributes against
 * these schemas, and rendering validates the values a template printed into them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { LiquidComponentDefinition } from "@sdxc/liquid/remix";
import type { Handle, RemixNode } from "remix/component";

import * as s from "remix/data-schema";

import type { ServiceStatus } from "~/app/services/status-page";
import type { SelectMonitorDailyStats } from "~/database/schema";

import UptimeBar from "~/resources/views/shared/uptime-bar";
import {
	SERVICE_STATUSES,
	StatusBadge,
	StatusBanner,
	StatusIcon,
} from "~/resources/views/status-pages/status-indicators";

/** One day of a service's history as a theme receives it. */
const HISTORY_DAY = s.object({
	date: s.string(),
	status: s.enum_(["up", "degraded", "down"] as const),
	total_checks: s.number(),
	successful_checks: s.number(),
});

/** A `status` attribute, written literally or printed from a service. */
const STATUS = s.object({ status: s.enum_(SERVICE_STATUSES) });

namespace ThemeUptimeBar {
	export interface Props {
		t: Translate;
		history: Array<
			Pick<SelectMonitorDailyStats, "date" | "status" | "total_checks" | "successful_checks">
		>;
	}
}

/** `<uptime-bar history={{ monitor.history }}>`: the 90-day bar, captioned in the visitor's language. */
function ThemeUptimeBar(handle: Handle<ThemeUptimeBar.Props>) {
	return () => {
		let { t } = handle.props;
		return (
			<UptimeBar
				days={handle.props.history}
				labels={{
					daysAgo: t("statusPage.uptimeBar.daysAgo"),
					today: t("statusPage.uptimeBar.today"),
					legend: {
						full: t("statusPage.uptimeBar.legend.full"),
						partial: t("statusPage.uptimeBar.legend.partial"),
						down: t("statusPage.uptimeBar.legend.down"),
						noData: t("statusPage.uptimeBar.legend.noData"),
					},
				}}
				formatUptime={(percentage) => t("statusPage.uptimeBar.tooltip.uptime", { percentage })}
			/>
		);
	};
}

namespace ThemeStatus {
	export interface Props {
		t: Translate;
		status: ServiceStatus;
		children?: RemixNode;
	}
}

/**
 * `<status-badge status={{ monitor.status }}>`: the status pill. Text written inside it
 * replaces the translated status label.
 */
function ThemeStatusBadge(handle: Handle<ThemeStatus.Props>) {
	return () => (
		<StatusBadge status={handle.props.status}>
			{hasContent(handle.props.children)
				? handle.props.children
				: handle.props.t(`statusPage.status.${handle.props.status}`)}
		</StatusBadge>
	);
}

/** `<status-icon status={{ monitor.status }}>`: the colored icon beside a service's name. */
function ThemeStatusIcon(handle: Handle<ThemeStatus.Props>) {
	return () => <StatusIcon status={handle.props.status} />;
}

/**
 * `<status-banner status={{ overall_status }}>`: the overall banner. Text written inside it
 * replaces the translated headline; an unknown overall status reads as operational.
 */
function ThemeStatusBanner(handle: Handle<ThemeStatus.Props>) {
	return () => {
		let status = handle.props.status === "unknown" ? "operational" : handle.props.status;
		return (
			<StatusBanner status={status}>
				{hasContent(handle.props.children)
					? handle.props.children
					: handle.props.t(`statusPage.banner.${status}`)}
			</StatusBanner>
		);
	};
}

/** Whether an element's children hold anything beyond whitespace, so an empty element keeps its default text. */
function hasContent(children: RemixNode): boolean {
	if (children === null || children === undefined || children === false) return false;
	if (typeof children === "string") return children.trim() !== "";
	if (Array.isArray(children)) return children.some((child: RemixNode) => hasContent(child));
	return true;
}

/** The name a template writes to place each element. */
export type ThemeComponentName = "uptime-bar" | "status-badge" | "status-icon" | "status-banner";

/**
 * The elements a theme can place, keyed by the name a template writes, labeled in the
 * visitor's language.
 *
 * @param t - Translates each component's default copy
 */
export function themeComponents(
	t: Translate,
): Record<ThemeComponentName, LiquidComponentDefinition> {
	return {
		"uptime-bar": {
			component: ThemeUptimeBar,
			attributes: withTranslator(t, s.object({ history: s.array(HISTORY_DAY) })),
		},
		"status-badge": { component: ThemeStatusBadge, attributes: withTranslator(t, STATUS) },
		"status-icon": { component: ThemeStatusIcon, attributes: withTranslator(t, STATUS) },
		"status-banner": { component: ThemeStatusBanner, attributes: withTranslator(t, STATUS) },
	};
}

/**
 * Adds the translator to whatever a schema accepted, so a component receives its copy as a
 * prop beside the attributes the template wrote.
 */
function withTranslator<output extends object>(
	t: Translate,
	schema: s.Schema<unknown, output>,
): s.Schema<unknown, output & { t: Translate }> {
	return s.createSchema<unknown, output & { t: Translate }>((value) => {
		let result = schema["~standard"].validate(value);
		if (result instanceof Promise) return { issues: [s.createIssue("Asynchronous schema", [])] };
		if (result.issues) return { issues: [...result.issues] };
		return { value: { ...result.value, t } };
	});
}
