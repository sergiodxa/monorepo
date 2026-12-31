/**
 * The states of a deploy as labeled dots, a dot on its own, and the stacked dots that sum up a filter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { hstack, vstack } from "@sdxc/u/layout";

import { StatusDot } from "./status-dot.js";

export default {
	states: () => (
		<div mix={vstack({ gap: 2, align: "start" })}>
			<StatusDot color="neutral">Queued</StatusDot>
			<StatusDot color="brand" pulse>
				Building
			</StatusDot>
			<StatusDot color="success">Ready</StatusDot>
			<StatusDot color="warning">Degraded</StatusDot>
			<StatusDot color="danger">Error</StatusDot>
		</div>
	),
	alone: () => (
		<div mix={hstack({ gap: 4, align: "center" })}>
			<StatusDot color="success" aria-label="Up" />
			<StatusDot color="brand" pulse aria-label="Checking" />
			<StatusDot color="danger" aria-label="Down" />
		</div>
	),
	summary: () => (
		<StatusDot.Summary
			colors={["success", "warning", "danger"]}
			count={3}
			total={5}
			label="3 of 5 statuses shown"
		/>
	),
} satisfies Stories;
