/**
 * Live preview island for `RangePicker`: a dashboard's time range as GET-form presets with
 * their letter keys, a custom range in a popover, and a select when the frame is narrow.
 * Hydrated with `rangePickerKeys()`, so pressing D, W, T or 3 picks a range.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is, maxIs } from "@sdxc/u/size";
import { rangePickerKeys } from "@sdxc/ui/app";
import { RangePicker } from "@sdxc/ui/app/range-picker";
import { clientEntry } from "remix/component";

/** The ranges a monitor's charts offer, each with the letter that picks it. */
const PRESETS = [
	{ value: "24h", description: "Last 24 hours", shortcut: "d" },
	{ value: "7d", description: "Last 7 days", shortcut: "w" },
	{ value: "30d", description: "Last 30 days", shortcut: "t" },
	{ value: "90d", description: "Last 90 days", shortcut: "3" },
];

/** The source the page shows, matching the markup below. */
const CODE = `<RangePicker
	value="7d"
	action="/examples/dashboard"
	params={{ monitor: "api" }}
	aria-label="Time range"
	applyLabel="Apply"
	mix={rangePickerKeys()}
>
	<RangePicker.Preset value="24h" description="Last 24 hours" shortcut="d">24h</RangePicker.Preset>
	<RangePicker.Preset value="7d" description="Last 7 days" shortcut="w">7d</RangePicker.Preset>
	<RangePicker.Preset value="30d" description="Last 30 days" shortcut="t">30d</RangePicker.Preset>
	<RangePicker.Preset value="90d" description="Last 90 days" shortcut="3">90d</RangePicker.Preset>
	<RangePicker.Custom startName="from" endName="to" max="2026-10-31" startLabel="From" endLabel="To" shortcut="c">
		Custom
	</RangePicker.Custom>
</RangePicker>`;

/** The picker with its keyboard layer, hydrated so its letter keys and select work. */
export const RangePickerPreview = clientEntry(import.meta.url, function RangePickerPreview() {
	return () => (
		<RangePicker
			value="7d"
			action="/examples/dashboard"
			params={{ monitor: "api" }}
			aria-label="Time range"
			applyLabel="Apply"
			mix={[rangePickerKeys(), is("100%"), maxIs("40rem")]}
		>
			{PRESETS.map((preset) => (
				<RangePicker.Preset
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
				max="2026-10-31"
				startLabel="From"
				endLabel="To"
				shortcut="c"
			>
				Custom
			</RangePicker.Custom>
		</RangePicker>
	);
});

/** What the preview registry reads: the source to show, and the island to draw. */
export default { code: CODE, render: () => <RangePickerPreview /> };
