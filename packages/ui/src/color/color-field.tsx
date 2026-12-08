/**
 * A labeled, described and validated color field: the root renders a text control
 * constrained to one color notation beside a live preview of its value, and the caller
 * writes the caption, description and error as parts. The preview paints the value at
 * render time, so it matches the control on first paint and on every server round-trip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { spacer, hstack } from "@sdxc/u/layout";
import { minIs } from "@sdxc/u/size";

import {
	FieldDescription,
	FieldErrorMessage,
	FieldLabel,
	FieldScope,
	wireField,
} from "../components/field-parts.js";
import { Input } from "../components/input.js";

import { ColorSwatch } from "./color-swatch.js";

/** Notation {@link ColorField} falls back to when `format` is omitted. */
const DEFAULT_FORMAT: ColorField.Format = "hex";

/**
 * Preview value {@link ColorField} falls back to when neither `value` nor
 * `defaultValue` is set, painting the preview's checkerboard fully so an
 * empty field reads as empty.
 */
const DEFAULT_SWATCH_VALUE = "transparent";

/**
 * Native `pattern` constraint for each supported notation, keyed off
 * {@link ColorField.Format}. Every pattern accepts the notation's short and
 * long forms, its optional alpha channel, and either component separator.
 */
const FORMAT_PATTERNS: Record<ColorField.Format, string> = {
	hex: "#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})",
	rgb: "rgba?\\(\\s*\\d{1,3}%?\\s*,?\\s*\\d{1,3}%?\\s*,?\\s*\\d{1,3}%?\\s*([,/]\\s*[0-9.]+%?\\s*)?\\)",
	hsl: "hsla?\\(\\s*-?\\d{1,3}(\\.\\d+)?(deg)?\\s*,?\\s*\\d{1,3}(\\.\\d+)?%\\s*,?\\s*\\d{1,3}(\\.\\d+)?%\\s*([,/]\\s*[0-9.]+%?\\s*)?\\)",
};

/**
 * Prop types for {@link ColorField} and its parts.
 */
export namespace ColorField {
	/**
	 * Semantic color role for the control's keyboard focus ring, each mapped
	 * to its matching `--ui-*` variables.
	 */
	export type Color = "brand" | "neutral" | "success" | "warning" | "danger";

	/**
	 * Notation the control's typed value is constrained to through its native
	 * `pattern`: `"hex"` for `#rgb`/`#rrggbb` and their alpha forms, `"rgb"`
	 * for `rgb()`/`rgba()`, and `"hsl"` for `hsl()`/`hsla()`.
	 */
	export type Format = "hex" | "rgb" | "hsl";

	/**
	 * Props accepted by {@link ColorField}. `mix` and the remaining native attributes
	 * style the root element; the control's own native attributes are listed below,
	 * and `children` holds the field's parts.
	 */
	export interface Props extends TagProps<"div"> {
		/** Semantic color role for the control's focus ring. Defaults to `"neutral"` when omitted. */
		color?: Color;
		/**
		 * Native `autofocus`. Defaults to `true` for the first invalid field of
		 * an enclosing {@link Form}'s `issues`, so a server round-trip lands
		 * keyboard focus on the first problem while staying script-free.
		 */
		autoFocus?: boolean;
		/**
		 * Notation the control's `pattern` constrains typed entry to. Defaults
		 * to {@link DEFAULT_FORMAT}.
		 */
		format?: Format;
		/** Native `name`; it also finds the enclosing {@link Form}'s issue for this field. */
		name?: string;
		/**
		 * Current value, as a literal color string in `format`'s notation, for a
		 * control a consumer tracks itself. This same string paints the preview.
		 */
		value?: string;
		/**
		 * Initial value, as a literal color string in `format`'s notation, for a
		 * control left to the platform's own uncontrolled state. This same
		 * string paints the preview whenever `value` is unset.
		 */
		defaultValue?: string;
		placeholder?: string;
		required?: boolean;
		disabled?: boolean;
		readOnly?: boolean;
		autoComplete?: string;
		/**
		 * The field's parts: `.Label`, `.Description` and `.Error`. The control row
		 * follows the caption, and the rest keep their order.
		 */
		children?: RemixNode;
	}

	/** Props accepted by {@link ColorField.Label}: a native `<label>` pointing at the control. */
	export interface LabelProps extends FieldScope.LabelProps {}
	/** Props accepted by {@link ColorField.Description}: a native `<p>` the control describes itself by. */
	export interface DescriptionProps extends FieldScope.DescriptionProps {}
	/** Props accepted by {@link ColorField.Error}: a native `<span>` holding the message. */
	export interface ErrorProps extends FieldScope.ErrorProps {}
}

/**
 * Renders a color field: a text control constrained by `format`'s native `pattern` beside
 * a {@link ColorSwatch} preview of the value, laid out with the parts the caller writes.
 *
 * @param handle Runtime handle carrying the root element's props and this instance's stable identifier.
 * @returns The render function producing the field's markup.
 * @example
 * <ColorField name="accentColor" defaultValue="#3b82f6">
 * 	<ColorField.Label>{t("form.accentColor.label")}</ColorField.Label>
 * </ColorField>
 * @example
 * <ColorField name="brandColor" format="rgb" defaultValue="rgb(16, 185, 129)">
 * 	<ColorField.Label>{t("form.brandColor.label")}</ColorField.Label>
 * 	<ColorField.Description>{t("form.brandColor.hint")}</ColorField.Description>
 * </ColorField>
 */
export function ColorField(handle: Handle<ColorField.Props>) {
	return () => {
		let {
			color,
			autoFocus,
			format,
			name,
			value,
			defaultValue,
			placeholder,
			required,
			disabled,
			readOnly,
			autoComplete,
			"aria-invalid": ariaInvalid,
			children,
			...rest
		} = handle.props;
		let field = wireField(handle, {
			slot: "color-field",
			children,
			name,
			color,
			autoFocus,
			ariaInvalid,
		});

		return (
			<FieldScope {...rest} context={field.context}>
				{field.arrange(
					<div data-slot="control" mix={hstack({ gap: 2, align: "center" })}>
						<Input
							{...field.control}
							type="text"
							name={name}
							value={value}
							defaultValue={defaultValue}
							placeholder={placeholder}
							pattern={FORMAT_PATTERNS[format ?? DEFAULT_FORMAT]}
							required={required}
							disabled={disabled}
							readOnly={readOnly}
							autoComplete={autoComplete}
							mix={[spacer(), minIs(0)]}
						/>
						<ColorSwatch value={value ?? defaultValue ?? DEFAULT_SWATCH_VALUE} size="lg" />
					</div>,
				)}
			</FieldScope>
		);
	};
}

ColorField.Label = FieldLabel;
ColorField.Description = FieldDescription;
ColorField.Error = FieldErrorMessage;
