/**
 * The status marks a public status page draws: the icon beside a service, its badge, and the
 * overall banner. The built-in page and the theme components render these same pieces, so a
 * themed page shows a status exactly as the built-in design does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { CircleCheckBigIcon, CircleMinusIcon, CircleXIcon, TriangleAlertIcon } from "@sdxc/icons";
import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { combine } from "@sdxc/u/general";
import { hstack, shrink } from "@sdxc/u/layout";
import { mbe, p } from "@sdxc/u/size";
import { weight } from "@sdxc/u/typography";
import { Badge } from "@sdxc/ui";

import type { ServiceStatus } from "~/app/services/status-page";
import type { BadgeTone } from "~/resources/components/badge";

import { badgeVariant } from "~/resources/components/badge";

/** Every status a service or a page can report, in the order a picker lists them. */
export const SERVICE_STATUSES = ["operational", "degraded", "down", "unknown"] as const;

const BANNER_MIX: Record<ServiceStatus, ReturnType<typeof combine>> = {
	operational: combine([bg("success.tint"), border("success.border"), fg("success.emphasis")]),
	degraded: combine([bg("warning.tint"), border("warning.border"), fg("warning.emphasis")]),
	down: combine([bg("danger.tint"), border("danger.border"), fg("danger.emphasis")]),
	unknown: combine([bg("success.tint"), border("success.border"), fg("success.emphasis")]),
};

/**
 * Icon shown in the overall-status banner. A page's overall status is never `"unknown"`, so
 * that entry shares the operational icon and keeps the map exhaustive.
 */
const BANNER_ICON: Record<ServiceStatus, typeof CircleCheckBigIcon> = {
	operational: CircleCheckBigIcon,
	degraded: TriangleAlertIcon,
	down: CircleXIcon,
	unknown: CircleCheckBigIcon,
};

const BADGE_TONE: Record<ServiceStatus, BadgeTone> = {
	operational: "up",
	degraded: "degraded",
	down: "down",
	unknown: "neutral",
};

const STATUS_ICON: Record<ServiceStatus, typeof CircleCheckBigIcon> = {
	operational: CircleCheckBigIcon,
	degraded: TriangleAlertIcon,
	down: CircleXIcon,
	unknown: CircleMinusIcon,
};

/** Colors a status icon to match its {@link BadgeTone}. */
const ICON_COLOR_MIX: Record<BadgeTone, ReturnType<typeof fg>> = {
	up: fg("success"),
	degraded: fg("warning"),
	down: fg("danger"),
	neutral: fg("neutral"),
};

export namespace StatusIcon {
	export interface Props {
		status: ServiceStatus;
	}
}

/** Colored status icon shown to the left of a service's name, at its full size beside a long one. */
export function StatusIcon(handle: Handle<StatusIcon.Props>) {
	return () => {
		let Icon = STATUS_ICON[handle.props.status];
		return <Icon size={16} mix={[shrink(0), ICON_COLOR_MIX[BADGE_TONE[handle.props.status]]]} />;
	};
}

export namespace StatusBadge {
	export interface Props {
		status: ServiceStatus;
		children?: RemixNode;
	}
}

/** A service's status as a toned pill; its children are the translated status label. */
export function StatusBadge(handle: Handle<StatusBadge.Props>) {
	return () => (
		<Badge {...badgeVariant(BADGE_TONE[handle.props.status])} mix={[shrink(0)]}>
			{handle.props.children}
		</Badge>
	);
}

export namespace StatusBanner {
	export interface Props {
		status: ServiceStatus;
		children?: RemixNode;
	}
}

/** The page-wide banner naming the overall status; its children are the translated headline. */
export function StatusBanner(handle: Handle<StatusBanner.Props>) {
	return () => {
		let Icon = BANNER_ICON[handle.props.status];
		return (
			<div
				mix={[
					hstack({ align: "center", justify: "center", gap: "10px" }),
					p("14px", "18px"),
					rounded("8px"),
					border({ color: "transparent", width: 1 }),
					weight(600),
					mbe("24px"),
					BANNER_MIX[handle.props.status],
				]}
			>
				<Icon size={22} mix={[shrink(0)]} />
				<span>{handle.props.children}</span>
			</div>
		);
	};
}
