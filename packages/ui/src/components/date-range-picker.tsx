/**
 * A date range control in one of two layouts: a caption over a
 * {@link DateRangePicker.Group} row joining the start and end inputs into one control,
 * or two independent `DateField`s side by side, each labeled, described and validated on
 * its own. The calendar is the platform's, so the whole range is pickable before any script loads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { attrs } from "@remix-run/component";
import { mergeMix } from "@sdxc/u/general";
import { flex, flexCol, gap, items } from "@sdxc/u/layout";

import { DatePicker } from "./date-picker.js";

/** Layout {@link DateRangePicker} falls back to when `layout` is omitted. */
const DEFAULT_LAYOUT: DateRangePicker.Layout = "joined";

/**
 * Prop types for {@link DateRangePicker} and its compound parts.
 * {@link DateRangePicker.Group} aliases {@link DatePicker.Group} directly,
 * since a row of fields reads the same for a range as for a single date.
 */
export namespace DateRangePicker {
	/**
	 * `"joined"` stacks a caption, the {@link DateRangePicker.Group} row and any supporting
	 * copy in a column. `"split"` lays two independent `DateField`s side by side under a
	 * `role="group"`, each aligned to its own start edge so one field's message never
	 * shifts the other's caption.
	 */
	export type Layout = "joined" | "split";

	/** Every native `<div>` attribute plus the `mix` passthrough; `children` composes the range. */
	export interface Props extends TagProps<"div"> {
		/** How the range lays out its children. Defaults to {@link DEFAULT_LAYOUT}. */
		layout?: Layout;
	}

	/**
	 * Every prop {@link DatePicker.GroupProps} accepts, unchanged. `children`
	 * composes the range's own start and end controls into one visual row.
	 */
	export interface GroupProps extends DatePicker.GroupProps {}
}

/**
 * Renders {@link DateRangePicker}'s root in its `layout`, holding the parts the caller
 * writes in the order written.
 *
 * @param handle Runtime handle carrying the root element's props.
 * @returns The render function producing the date range picker's markup.
 * @example
 * <DateRangePicker layout="split">
 * 	<DateField name="checkIn"><DateField.Label>{t("form.stay.checkIn")}</DateField.Label></DateField>
 * 	<DateField name="checkOut"><DateField.Label>{t("form.stay.checkOut")}</DateField.Label></DateField>
 * </DateRangePicker>
 * @example
 * <DateRangePicker>
 * 	<Label htmlFor="tripStart">{t("form.trip.label")}</Label>
 * 	<DateRangePicker.Group>
 * 		<Input id="tripStart" type="date" name="tripStart" aria-label={t("form.trip.start")} />
 * 		<Input id="tripEnd" type="date" name="tripEnd" aria-label={t("form.trip.end")} />
 * 	</DateRangePicker.Group>
 * </DateRangePicker>
 */
export function DateRangePicker(handle: Handle<DateRangePicker.Props>) {
	return () => {
		let { layout = DEFAULT_LAYOUT, mix, ...rest } = handle.props;

		return (
			<div
				{...rest}
				data-slot="date-range-picker"
				data-layout={layout}
				mix={mergeMix(
					layout === "split"
						? [attrs({ role: "group" }), flex(), gap(2), items("start")]
						: [flex(), flexCol(), gap(1)],
					mix,
				)}
			/>
		);
	};
}

/**
 * Renders {@link DateRangePicker}'s control row: identical to
 * {@link DatePicker.Group}'s markup and focus-within outline. `children`
 * composes the range's start and end controls with {@link DateRangePicker.Button}, and the row gains a keyboard focus ring whenever focus lands anywhere inside it.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the row's markup.
 * @example
 * <DateRangePicker.Group>
 * 	<Input id="tripStart" type="date" name="tripStart" aria-label={t("form.trip.start")} />
 * 	<Input id="tripEnd" type="date" name="tripEnd" aria-label={t("form.trip.end")} />
 * </DateRangePicker.Group>
 */
DateRangePicker.Group = DatePicker.Group;
