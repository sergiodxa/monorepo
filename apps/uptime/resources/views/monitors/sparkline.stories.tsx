/**
 * The line of a monitor's latest response times: with a spike, flat, with one check, and with none.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { minutesAgo, STORY_INTL } from "~/app/test/stories";
import Sparkline from "~/resources/views/monitors/sparkline";

/** One point a minute, the last one now. */
function points(...times: number[]) {
	return times.map((responseTimeMs, index) => ({
		responseTimeMs,
		timestamp: new Date(minutesAgo(times.length - index)).toISOString(),
	}));
}

export default {
	spike: () => (
		<Sparkline points={points(180, 190, 172, 210, 880, 640, 205, 188, 190, 176)} t={STORY_INTL.t} />
	),
	flat: () => <Sparkline points={points(180, 180, 180, 180)} t={STORY_INTL.t} />,
	oneCheck: () => <Sparkline points={points(180)} t={STORY_INTL.t} />,
	empty: () => <Sparkline points={[]} t={STORY_INTL.t} />,
} satisfies Stories;
