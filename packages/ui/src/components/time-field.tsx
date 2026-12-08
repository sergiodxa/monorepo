/**
 * A labeled, described and validated time field: the root renders a native
 * `<input type="time">` from its native attributes, and the caller writes the caption,
 * description and error as parts. Every id and `aria-describedby` link between them
 * comes from this instance's own identifier, leaving no id bookkeeping to the caller.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { tabularNums } from "@sdxc/u/typography";

import {
	FieldDescription,
	FieldErrorMessage,
	FieldLabel,
	FieldScope,
	wireField,
} from "./field-parts.js";
import { Input } from "./input.js";

/**
 * Prop types for {@link TimeField} and its parts.
 */
export namespace TimeField {
	/**
	 * Semantic color role for the control's keyboard focus ring, each mapped
	 * to its matching `--ui-*` variables.
	 */
	export type Color = "brand" | "neutral" | "success" | "warning" | "danger";

	/**
	 * Props accepted by {@link TimeField}. `mix` and the remaining native attributes
	 * style the root element; the control's own native attributes are listed below,
	 * and `children` holds the field's parts.
	 */
	export interface Props extends TagProps<"div"> {
		/** Semantic color role for the control's focus ring. Defaults to `"neutral"` when omitted. */
		color?: Color;
		/**
		 * Native `autofocus`. Defaults to `true` for the first invalid field of an
		 * enclosing {@link Form}'s `issues`, landing keyboard focus on the problem
		 * after a server round-trip; pass it explicitly to override for this field.
		 */
		autoFocus?: boolean;
		/** Native `name`; it also finds the enclosing {@link Form}'s issue for this field. */
		name?: string;
		/** Current value, in the platform's `"HH:mm"` (or `"HH:mm:ss"`) format, for a control a consumer tracks itself. */
		value?: string;
		/** Initial value, in that same format, for a control left to the platform's own uncontrolled state. */
		defaultValue?: string;
		/** Earliest accepted time, in the same `"HH:mm"`/`"HH:mm:ss"` format. */
		min?: string;
		/** Latest accepted time, in the same `"HH:mm"`/`"HH:mm:ss"` format. */
		max?: string;
		/** Granularity of the accepted value, in seconds; `1` surfaces a seconds digit beside hours and minutes. */
		step?: number;
		required?: boolean;
		disabled?: boolean;
		readOnly?: boolean;
		/** Native autofill hint. */
		autoComplete?: string;
		/**
		 * The field's parts: `.Label`, `.Description` and `.Error`. The control follows
		 * the caption, and the rest keep their order.
		 */
		children?: RemixNode;
	}

	/** Props accepted by {@link TimeField.Label}: a native `<label>` pointing at the control. */
	export interface LabelProps extends FieldScope.LabelProps {}
	/** Props accepted by {@link TimeField.Description}: a native `<p>` the control describes itself by. */
	export interface DescriptionProps extends FieldScope.DescriptionProps {}
	/** Props accepted by {@link TimeField.Error}: a native `<span>` holding the message. */
	export interface ErrorProps extends FieldScope.ErrorProps {}
}

/**
 * Renders a time field: the native time control, laid out with the parts the caller
 * writes. An error, from `.Error` or an enclosing {@link Form}'s issue for `name`, marks
 * the control invalid and recolors its border and ring to the danger tone.
 *
 * @param handle Runtime handle carrying the root element's props and this instance's stable identifier.
 * @returns The render function producing the field's markup.
 * @example
 * <TimeField name="reminderAt">
 * 	<TimeField.Label>{t("form.reminder.label")}</TimeField.Label>
 * </TimeField>
 * @example
 * <TimeField name="opensAt" min="09:00" max="17:00">
 * 	<TimeField.Label>{t("form.opensAt.label")}</TimeField.Label>
 * 	<TimeField.Description>{t("form.opensAt.hint")}</TimeField.Description>
 * </TimeField>
 */
export function TimeField(handle: Handle<TimeField.Props>) {
	return () => {
		let {
			color,
			autoFocus,
			name,
			value,
			defaultValue,
			min,
			max,
			step,
			required,
			disabled,
			readOnly,
			autoComplete,
			"aria-invalid": ariaInvalid,
			children,
			...rest
		} = handle.props;
		let field = wireField(handle, {
			slot: "time-field",
			children,
			name,
			color,
			autoFocus,
			ariaInvalid,
		});

		return (
			<FieldScope {...rest} context={field.context}>
				{field.arrange(
					<Input
						{...field.control}
						type="time"
						name={name}
						value={value}
						defaultValue={defaultValue}
						min={min}
						max={max}
						step={step}
						required={required}
						disabled={disabled}
						readOnly={readOnly}
						autoComplete={autoComplete}
						mix={tabularNums()}
					/>,
				)}
			</FieldScope>
		);
	};
}

TimeField.Label = FieldLabel;
TimeField.Description = FieldDescription;
TimeField.Error = FieldErrorMessage;
