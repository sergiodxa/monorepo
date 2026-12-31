/**
 * A caption for a form control, associated with its field either through
 * the native `for`/`id` relationship (set `htmlFor` to the field's `id`) or
 * by wrapping the control as a child. It renders as a single line of
 * emphasized text at the library's default label size, weight, and color.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { fg } from "@sdxc/u/color";
import { mergeMix } from "@sdxc/u/general";
import { gap, inlineFlex, items } from "@sdxc/u/layout";
import { when } from "@sdxc/u/state";
import { fontSize, leading, weight } from "@sdxc/u/typography";

/** A checkbox, radio or switch written directly in the label, read beside its text. */
const HOLDS_A_TOGGLE = '&:has(> input:is([type="checkbox"], [type="radio"]))';

/**
 * Prop types for {@link Label}.
 */
export namespace Label {
	/**
	 * Every native `<label>` attribute, unchanged, plus the `mix` passthrough.
	 * Renders at the library's default caption size, medium weight, and
	 * emphasized neutral foreground; set `htmlFor` or nest the field as a child.
	 */
	export interface Props extends TagProps<"label"> {}
}

/**
 * Renders its children inside a native `<label>` element, sized and colored
 * as a form field caption. Pair it with a field by setting `htmlFor` to the
 * field's `id`, or wrap the field directly so the platform associates them; a wrapped
 * checkbox, radio or switch sits a small gap from the text, on either side of it.
 *
 * @param handle Runtime handle carrying the host `<label>`'s props.
 * @returns The render function producing the label's markup.
 * @example
 * <Label htmlFor="email">{t("form.email.label")}</Label>
 * @example
 * <Label>
 * 	{t("form.newsletter.label")}
 * 	<input type="checkbox" name="newsletter" />
 * </Label>
 */
export function Label(handle: Handle<Label.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<label
				{...rest}
				mix={mergeMix(
					[
						weight("medium"),
						fg("neutral.emphasis"),
						fontSize("sm"),
						leading("none"),
						when(HOLDS_A_TOGGLE, [inlineFlex(), items("center"), gap(2)]),
					],
					mix,
				)}
			/>
		);
	};
}
