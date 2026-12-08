/**
 * A labeled, described and validated date field: the root renders a native
 * `<input type="date">` from its native attributes, and the caller writes the caption,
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
 * Prop types for {@link DateField} and its parts.
 */
export namespace DateField {
	/**
	 * Semantic color role for the control's keyboard focus ring, each mapped
	 * to its matching `--ui-*` variables.
	 */
	export type Color = "brand" | "neutral" | "success" | "warning" | "danger";

	/**
	 * Props accepted by {@link DateField}. `mix` and the remaining native attributes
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
		/** Current value, in `YYYY-MM-DD` form, for a control a consumer tracks itself. */
		value?: string;
		/** Initial value, in `YYYY-MM-DD` form, for a control left to the platform's own uncontrolled state. */
		defaultValue?: string;
		/** Earliest accepted date, in `YYYY-MM-DD` form. */
		min?: string;
		/** Latest accepted date, in `YYYY-MM-DD` form. */
		max?: string;
		/** Granularity, in days, the control's value must fall on. */
		step?: number;
		required?: boolean;
		disabled?: boolean;
		readOnly?: boolean;
		/** Native autofill hint, e.g. `"bday"`. */
		autoComplete?: string;
		/**
		 * The field's parts: `.Label`, `.Description` and `.Error`. The control follows
		 * the caption, and the rest keep their order.
		 */
		children?: RemixNode;
	}

	/** Props accepted by {@link DateField.Label}: a native `<label>` pointing at the control. */
	export interface LabelProps extends FieldScope.LabelProps {}
	/** Props accepted by {@link DateField.Description}: a native `<p>` the control describes itself by. */
	export interface DescriptionProps extends FieldScope.DescriptionProps {}
	/** Props accepted by {@link DateField.Error}: a native `<span>` holding the message. */
	export interface ErrorProps extends FieldScope.ErrorProps {}
}

/**
 * Renders a date field: the native date control, laid out with the parts the caller
 * writes. An error, from `.Error` or an enclosing {@link Form}'s issue for `name`, marks
 * the control invalid and recolors its border and ring to the danger tone.
 *
 * @param handle Runtime handle carrying the root element's props and this instance's stable identifier.
 * @returns The render function producing the field's markup.
 * @example
 * <DateField name="birthday" autoComplete="bday">
 * 	<DateField.Label>{t("form.birthday.label")}</DateField.Label>
 * </DateField>
 * @example
 * <DateField name="startDate" min="2026-01-01" max="2026-12-31">
 * 	<DateField.Label>{t("form.startDate.label")}</DateField.Label>
 * 	<DateField.Description>{t("form.startDate.hint")}</DateField.Description>
 * </DateField>
 */
export function DateField(handle: Handle<DateField.Props>) {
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
			slot: "date-field",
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
						type="date"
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

DateField.Label = FieldLabel;
DateField.Description = FieldDescription;
DateField.Error = FieldErrorMessage;
