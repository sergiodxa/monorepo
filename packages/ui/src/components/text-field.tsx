/**
 * A labeled, described and validated single-line text field: the root renders the
 * control from its native attributes, and the caller writes the caption, description,
 * error and addons as parts. Every id and `aria-describedby` link between them comes
 * from this instance's own identifier, leaving no id bookkeeping to the caller.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { pie } from "@sdxc/u/size";

import {
	FieldDescription,
	FieldErrorMessage,
	FieldLabel,
	FieldPrefix,
	FieldReveal,
	FieldScope,
	FieldSuffix,
	wireField,
} from "./field-parts.js";
import { Input } from "./input.js";

/** Native `<input>` `type` {@link TextField} falls back to when `type` is omitted. */
const DEFAULT_TYPE: TextField.Type = "text";

/** The room a password leaves at its end for the `.Reveal` button over it. */
const REVEAL_INSET = "var(--ui-text-field-reveal-inset, 2.5rem)";

/**
 * Prop types for {@link TextField} and its parts.
 */
export namespace TextField {
	/**
	 * Semantic color role for the control's keyboard focus ring, each mapped
	 * to its matching `--ui-*` variables.
	 */
	export type Color = "brand" | "neutral" | "success" | "warning" | "danger";

	/**
	 * Native `<input>` `type` this field renders a single-line, text-like
	 * control for. A checkbox, radio, or file control each has its own
	 * dedicated component instead of a `type` value here.
	 */
	export type Type = "text" | "email" | "password" | "tel" | "url" | "search" | "number";

	/**
	 * Props accepted by {@link TextField}. `mix` and the remaining native attributes
	 * style the root element; the control's own native attributes are listed below,
	 * and `children` holds the field's parts.
	 */
	export interface Props extends Omit<TagProps<"div">, "prefix"> {
		/** Semantic color role for the control's focus ring. Defaults to `"neutral"` when omitted. */
		color?: Color;
		/**
		 * Native `autofocus`. Defaults to `true` for the first invalid field of
		 * an enclosing {@link Form}'s `issues`, landing keyboard focus on the
		 * problem with no client JavaScript; pass explicitly to override.
		 */
		autoFocus?: boolean;
		/** Native `<input>` `type`. Defaults to {@link DEFAULT_TYPE}. */
		type?: Type;
		/** Native `name`; it also finds the enclosing {@link Form}'s issue for this field. */
		name?: string;
		value?: string;
		defaultValue?: string;
		placeholder?: string;
		required?: boolean;
		disabled?: boolean;
		readOnly?: boolean;
		autoComplete?: string;
		pattern?: string;
		minLength?: number;
		maxLength?: number;
		/**
		 * The field's parts: `.Label`, `.Description`, `.Error`, `.Prefix`, `.Suffix` and `.Reveal`.
		 * The control follows the caption, the addons join it, and the rest keep their order.
		 */
		children?: RemixNode;
	}

	/** Props accepted by {@link TextField.Label}: a native `<label>` pointing at the control. */
	export interface LabelProps extends FieldScope.LabelProps {}
	/** Props accepted by {@link TextField.Description}: a native `<p>` the control describes itself by. */
	export interface DescriptionProps extends FieldScope.DescriptionProps {}
	/** Props accepted by {@link TextField.Error}: a native `<span>` holding the message. */
	export interface ErrorProps extends FieldScope.ErrorProps {}
	/** Props accepted by {@link TextField.Prefix}: a native `<label>` joined to the control's leading edge. */
	export interface PrefixProps extends FieldScope.AddonProps {}
	/** Props accepted by {@link TextField.Suffix}: a native `<label>` joined to the control's trailing edge. */
	export interface SuffixProps extends FieldScope.AddonProps {}
	/** Props accepted by {@link TextField.Reveal}: the {@link Button} over a password's end, named by `aria-label`. */
	export interface RevealProps extends FieldScope.RevealProps {}
}

/**
 * Renders a text field: the control from the native attributes, laid out with the parts
 * the caller writes. A `.Prefix` or `.Suffix` joins the control as one bordered field; an
 * enclosing {@link Form}'s issue for `name` shows as the error when no `.Error` is written.
 *
 * @param handle Runtime handle carrying the root element's props and this instance's stable identifier.
 * @returns The render function producing the field's markup.
 * @example
 * <TextField type="email" name="email" required>
 * 	<TextField.Label>{t("form.email.label")}</TextField.Label>
 * </TextField>
 * @example
 * <TextField name="slug">
 * 	<TextField.Label>{t("settings.slug.label")}</TextField.Label>
 * 	<TextField.Prefix>pulse.dev/</TextField.Prefix>
 * 	<TextField.Description>{t("settings.slug.hint")}</TextField.Description>
 * </TextField>
 * @example
 * <TextField name="username" defaultValue="ab">
 * 	<TextField.Label>{t("form.username.label")}</TextField.Label>
 * 	<TextField.Error>{t("form.username.tooShort")}</TextField.Error>
 * </TextField>
 * @example
 * <TextField type="password" name="password">
 * 	<TextField.Label>{t("form.password.label")}</TextField.Label>
 * 	<TextField.Reveal aria-label={t("form.password.show")} />
 * </TextField>
 */
export function TextField(handle: Handle<TextField.Props>) {
	return () => {
		let {
			color,
			autoFocus,
			type,
			name,
			value,
			defaultValue,
			placeholder,
			required,
			disabled,
			readOnly,
			autoComplete,
			pattern,
			minLength,
			maxLength,
			"aria-invalid": ariaInvalid,
			children,
			...rest
		} = handle.props;
		let field = wireField(handle, {
			slot: "text-field",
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
						type={(type ?? DEFAULT_TYPE) as never}
						name={name}
						value={value}
						defaultValue={defaultValue}
						placeholder={placeholder}
						required={required}
						disabled={disabled}
						readOnly={readOnly}
						autoComplete={autoComplete}
						pattern={pattern}
						minLength={minLength}
						maxLength={maxLength}
						mix={field.hasReveal ? [pie(REVEAL_INSET)] : undefined}
					/>,
				)}
			</FieldScope>
		);
	};
}

TextField.Label = FieldLabel;
TextField.Description = FieldDescription;
TextField.Error = FieldErrorMessage;
TextField.Prefix = FieldPrefix;
TextField.Suffix = FieldSuffix;
TextField.Reveal = FieldReveal;
