/**
 * The buttons that check an HTTP monitor and run a browser flow by hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import StoryIntl from "~/app/test/story-intl";
import RunFlowButton from "~/resources/components/run-flow-button";
import RunMonitorButton from "~/resources/components/run-monitor-button";

export default {
	monitor: () => (
		<StoryIntl>
			<RunMonitorButton
				action="/run"
				monitorId="http_home"
				statusUrl="/run-status"
				name="Home page"
			/>
		</StoryIntl>
	),
	flow: () => (
		<StoryIntl>
			<RunFlowButton action="/run" monitorId="flow_checkout" name="Checkout" />
		</StoryIntl>
	),
} satisfies Stories;
