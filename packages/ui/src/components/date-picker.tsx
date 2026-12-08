/**
 * A labeled date control composed from a caption, a {@link DatePicker.Group} row joining
 * one or more native date inputs into a single control, and any supporting copy. The
 * calendar is the platform's: each input is a native date input, so the picker, its
 * keyboard handling and its locale all come from the browser before any script loads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { outline } from "@sdxc/u/color";
import { roundedCorner } from "@sdxc/u/effects";
import { raw, mergeMix } from "@sdxc/u/general";
import { flex, flexCol, gap, items } from "@sdxc/u/layout";
import { mis } from "@sdxc/u/size";
import { z } from "@sdxc/u/stacking";
import { when } from "@sdxc/u/state";

/**
 * Prop types for {@link DatePicker} and its compound parts.
 */
export namespace DatePicker {
	/**
	 * Every native `<div>` attribute plus the `mix` passthrough. `children` composes the
	 * control: typically a `Label`, a {@link DatePicker.Group} and a `Description`. A lone
	 * labeled date input is a `DateField`.
	 */
	export interface Props extends TagProps<"div"> {}

	/**
	 * Every native `<div>` attribute, unchanged, plus the `mix` passthrough.
	 * `children` composes the field's own control, and a second one for a
	 * range, into one visual row.
	 */
	export interface GroupProps extends TagProps<"div"> {}
}

/**
 * Renders {@link DatePicker}'s root: a column stacking the caption, the joined row and
 * any supporting copy the caller writes, in the order written.
 *
 * @param handle Runtime handle carrying the root element's props.
 * @returns The render function producing the date picker's markup.
 * @example
 * <DatePicker>
 * 	<Label htmlFor="startDate">{t("form.startDate.label")}</Label>
 * 	<DatePicker.Group>
 * 		<Input id="startDate" type="date" name="startDate" />
 * 	</DatePicker.Group>
 * </DatePicker>
 */
export function DatePicker(handle: Handle<DatePicker.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<div {...rest} data-slot="date-picker" mix={mergeMix([flex(), flexCol(), gap(1)], mix)} />
		);
	};
}

/**
 * Renders {@link DatePicker}'s control row: a flex host laying one or more date
 * controls side by side and joining their edges, so a pair reads as one field.
 * Focus and validity are drawn the way `Group` draws them — focus by the control
 * that holds it, validity once around the row.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the row's markup.
 * @example
 * <DatePicker.Group>
 * 	<Input id="startDate" type="date" name="startDate" />
 * </DatePicker.Group>
 */
DatePicker.Group = function DatePickerGroup(handle: Handle<DatePicker.GroupProps>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<div
				{...rest}
				data-slot="group"
				mix={mergeMix(
					[
						flex(),
						items("center"),
						/**
						 * The fields compose into one control, so the pair keeps the rounding on its own
						 * outer corners and the seam the two share is drawn once.
						 */
						when("& > *:not(:first-child)", [
							roundedCorner("start-start", "none"),
							roundedCorner("end-start", "none"),
							mis("-1px"),
						]),
						when("& > *:not(:last-child)", [
							roundedCorner("start-end", "none"),
							roundedCorner("end-end", "none"),
						]),
						/**
						 * Focus shows on the field holding it, naming which date has it where a ring around
						 * the pair names only the group. That field is raised so its ring crosses the seam.
						 */
						when("& > *:focus-visible", z(1)),
						/**
						 * Validity belongs to the pair, since a range is one value and half of one makes it
						 * invalid: one ring is drawn around the group and each field's own ring is released,
						 * so the seam shows one field needing attention.
						 */
						when(
							'&:has(> :user-invalid), &:has(> [aria-invalid="true"])',
							outline({ color: "danger.ring", offset: 2 }),
						),
						when(
							'& > :user-invalid:not(:focus-visible), & > [aria-invalid="true"]:not(:focus-visible)',
							/**
							 * Important so it reaches across to the cascade layer where `Input` states the field's
							 * invalid ring. The selector excludes `:focus-visible`, so a field being filled in still
							 * shows its own focus ring.
							 */
							raw({ outline: "none !important" }),
						),
					],
					mix,
				)}
			/>
		);
	};
};
