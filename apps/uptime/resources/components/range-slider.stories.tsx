/**
 * A range: as it opens, at its end, and on a scale of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { RangeSlider } from "~/resources/components/range-slider";

export default {
	usual: () => (
		<RangeSlider
			label="Check Interval"
			description="How often the monitor runs."
			name="interval_seconds"
			min={60}
			max={3600}
			step={60}
			defaultValue={600}
			scale={60}
			unit="m"
			rangeLabels={["1m", "60m"]}
		/>
	),
	atItsEnd: () => (
		<RangeSlider
			label="Alert Before Expiry"
			name="days"
			min={1}
			max={90}
			defaultValue={90}
			unit=" days"
			rangeLabels={["1 day", "90 days"]}
		/>
	),
} satisfies Stories;
