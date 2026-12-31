/**
 * Every status a monitor is shown with beside its title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import StoryIntl from "~/app/test/story-intl";
import MonitorStatus from "~/resources/components/monitor-status";

/** The status as a monitor's page draws it. */
function Status(handle: Handle<{ status: "up" | "degraded" | "down" | "unknown" | "disabled" }>) {
	return () => (
		<StoryIntl>
			<MonitorStatus status={handle.props.status} statusUrl="/run-status" celebrate={false} />
		</StoryIntl>
	);
}

export default {
	up: () => <Status status="up" />,
	degraded: () => <Status status="degraded" />,
	down: () => <Status status="down" />,
	unknown: () => <Status status="unknown" />,
	disabled: () => <Status status="disabled" />,
} satisfies Stories;
