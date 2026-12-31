/**
 * A dashboard's time range: presets with the letter that picks each one, and a custom range in
 * effect. A narrow container shows the same choices as a select.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import { is, maxIs } from "@sdxc/u/size";

import { rangePickerKeys } from "./mixins/range-picker-keys.js";
import { RANGE_PICKER_CUSTOM_VALUE, RangePicker } from "./range-picker.js";

/** The ranges a monitor's charts offer, each with the letter that picks it. */
const PRESETS = [
	{ value: "24h", description: "Last 24 hours", shortcut: "d" },
	{ value: "7d", description: "Last 7 days", shortcut: "w" },
	{ value: "30d", description: "Last 30 days", shortcut: "t" },
	{ value: "90d", description: "Last 90 days", shortcut: "3" },
];

/** Props {@link MonitorRange} serializes, which is why they are a `type`. */
type MonitorRangeProps = { value: string; start?: string; end?: string };

/** The picker with its keyboard layer, so its letters pick a range. */
export const MonitorRange = clientEntry(
	import.meta.url,
	function MonitorRange(handle: Handle<MonitorRangeProps>) {
		return () => (
			<RangePicker
				value={handle.props.value}
				action="?"
				params={{ monitor: "api" }}
				aria-label="Time range"
				applyLabel="Apply"
				mix={[rangePickerKeys(), is("100%"), maxIs("40rem")]}
			>
				{PRESETS.map((preset) => (
					<RangePicker.Preset
						key={preset.value}
						value={preset.value}
						description={preset.description}
						shortcut={preset.shortcut}
					>
						{preset.value}
					</RangePicker.Preset>
				))}
				<RangePicker.Custom
					startName="from"
					endName="to"
					start={handle.props.start}
					end={handle.props.end}
					max="2026-10-31"
					startLabel="From"
					endLabel="To"
					shortcut="c"
				>
					Custom
				</RangePicker.Custom>
			</RangePicker>
		);
	},
);

export default {
	preset: () => <MonitorRange value="7d" />,
	customRange: () => (
		<MonitorRange value={RANGE_PICKER_CUSTOM_VALUE} start="2026-10-05" end="2026-10-19" />
	),
} satisfies Stories;
