/**
 * "What will shipping cost?" on a cart page: a GET form taking a postcode, then each way the
 * order could travel with its arrival date and price. The answer lives in the URL, so the
 * estimate survives a reload and a shared link without script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";

import { Button } from "../components/button.js";
import { Input } from "../components/input.js";

/** The marker attribute the estimate's layout selects its parts by. */
const PART = "data-shipping-estimate-part";

/** What a part reads when no estimate surrounds it. */
const DEFAULT_CONTEXT: ShippingEstimate.Context = {
	headingId: "shipping-estimate-heading",
	inputId: "shipping-estimate-field",
	errorId: "shipping-estimate-error",
	invalid: false,
};

/** Prop types for {@link ShippingEstimate} and its parts. */
export namespace ShippingEstimate {
	/** Props accepted by {@link ShippingEstimate}; the host is a `<div role="group">`. */
	export interface Props extends TagProps<"div"> {
		/** The postcode gave no options: the field is marked invalid and described by the `.Error`. */
		invalid?: boolean;
	}

	/** What the estimate shares with its parts. */
	export interface Context {
		headingId: string;
		inputId: string;
		errorId: string;
		invalid: boolean;
	}

	/** Every native `<p>` attribute. */
	export interface TextProps extends TagProps<"p"> {}

	/** Props accepted by {@link ShippingEstimate.Form}; the host is a `<form method="get">`. */
	export interface FormProps extends Omit<TagProps<"form">, "method" | "action"> {
		/** The page the form reads back, usually the cart itself. */
		action: string;
		/** Hidden fields the query keeps, such as the country. */
		fields?: Record<string, string>;
	}

	/** Every native `<label>` attribute. */
	export interface LabelProps extends TagProps<"label"> {}

	/** Every {@link Input} prop; `name` defaults to "postcode". */
	export type InputProps = Input.Props;

	/** Every {@link Button} prop; the children are its words, such as "Estimate". */
	export interface SubmitProps extends Button.Props {}

	/** Every native `<ul>` attribute. */
	export interface OptionsProps extends TagProps<"ul"> {}

	/** Every native `<li>` attribute. */
	export interface OptionProps extends TagProps<"li"> {}

	/** Every native `<span>` attribute. */
	export interface SpanProps extends TagProps<"span"> {}
}

/**
 * Reads the nearest estimate's ids and state, or the defaults when a part renders alone.
 *
 * @param handle Runtime handle of the part performing the lookup.
 */
function readEstimate(handle: Handle<unknown, any>): ShippingEstimate.Context {
	return (
		(handle.context.get(ShippingEstimate) as ShippingEstimate.Context | undefined) ??
		DEFAULT_CONTEXT
	);
}

/**
 * Renders a group named by its `.Heading`, stacking the `.Form` and, once a postcode is
 * answered, the `.Options` with each price end-aligned in tabular figures.
 *
 * @example
 * <ShippingEstimate>
 * 	<ShippingEstimate.Heading>Estimate shipping</ShippingEstimate.Heading>
 * 	<ShippingEstimate.Form action="/cart">
 * 		<ShippingEstimate.Label>Postcode</ShippingEstimate.Label>
 * 		<ShippingEstimate.Input value="SW1A 1AA" />
 * 		<ShippingEstimate.Submit>Estimate</ShippingEstimate.Submit>
 * 	</ShippingEstimate.Form>
 * 	<ShippingEstimate.Options>
 * 		<ShippingEstimate.Option>
 * 			<ShippingEstimate.Method>Standard</ShippingEstimate.Method>
 * 			<ShippingEstimate.Arrives>Arrives Tue 24 Nov</ShippingEstimate.Arrives>
 * 			<ShippingEstimate.Price>£4.95</ShippingEstimate.Price>
 * 		</ShippingEstimate.Option>
 * 	</ShippingEstimate.Options>
 * </ShippingEstimate>
 */
export function ShippingEstimate(handle: Handle<ShippingEstimate.Props, ShippingEstimate.Context>) {
	return () => {
		let { id, invalid = false, mix, ...rest } = handle.props;
		let base = id ?? handle.id;
		let headingId = `${base}-heading`;
		handle.context.set({
			headingId,
			inputId: `${base}-field`,
			errorId: `${base}-error`,
			invalid,
		});
		return (
			<div
				role="group"
				aria-labelledby={headingId}
				data-slot="shipping-estimate"
				{...rest}
				id={id}
				mix={mergeMix([raw({ display: "grid", gap: "0.75rem" })], mix)}
			/>
		);
	};
}

/** The group's heading, such as "Estimate shipping", which names it. */
ShippingEstimate.Heading = function ShippingEstimateHeading(
	handle: Handle<ShippingEstimate.TextProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				id={readEstimate(handle).headingId}
				data-slot="shipping-estimate-heading"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0",
							fontSize: "0.875rem",
							fontWeight: "650",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The GET form: the `.Label` across the top, the `.Input` and `.Submit` side by side, and
 * the `.Error` under them. The answer lives in the URL, so it survives a reload.
 */
ShippingEstimate.Form = function ShippingEstimateForm(handle: Handle<ShippingEstimate.FormProps>) {
	return () => {
		let { action, children, fields = {}, mix, ...rest } = handle.props;
		return (
			<form
				data-slot="shipping-estimate-form"
				{...rest}
				method="get"
				action={action}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr) auto",
							columnGap: "0.5rem",
							rowGap: "0.375rem",
							[`& > [${PART}=row]`]: { gridColumn: "1 / -1" },
						}),
					],
					mix,
				)}
			>
				{Object.entries(fields).map(([field, fieldValue]) => (
					<input type="hidden" name={field} value={fieldValue} />
				))}
				{children}
			</form>
		);
	};
};

/** The field's label, such as "Postcode". */
ShippingEstimate.Label = function ShippingEstimateLabel(
	handle: Handle<ShippingEstimate.LabelProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<label
				htmlFor={readEstimate(handle).inputId}
				data-slot="shipping-estimate-label"
				{...rest}
				data-shipping-estimate-part="row"
				mix={mergeMix([raw({ fontSize: "0.8125rem", color: "var(--ui-neutral-fg-muted)" })], mix)}
			/>
		);
	};
};

/** The postcode field, marked invalid and described by the `.Error` while the estimate is `invalid`. */
ShippingEstimate.Input = function ShippingEstimateInput(
	handle: Handle<ShippingEstimate.InputProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		let estimate = readEstimate(handle);
		return (
			<Input
				id={estimate.inputId}
				name="postcode"
				autocomplete="postal-code"
				data-slot="shipping-estimate-input"
				{...rest}
				aria-invalid={estimate.invalid ? "true" : undefined}
				aria-describedby={estimate.invalid ? estimate.errorId : undefined}
				mix={mergeMix([raw({ minInlineSize: "0" })], mix)}
			/>
		);
	};
};

/** The submit button beside the field. */
ShippingEstimate.Submit = function ShippingEstimateSubmit(
	handle: Handle<ShippingEstimate.SubmitProps>,
) {
	return () => (
		<Button
			type="submit"
			variant="outline"
			data-slot="shipping-estimate-submit"
			{...handle.props}
		/>
	);
};

/** Why the postcode gave no options, in the danger colour; the field points to it. */
ShippingEstimate.Error = function ShippingEstimateError(
	handle: Handle<ShippingEstimate.TextProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				id={readEstimate(handle).errorId}
				data-slot="shipping-estimate-error"
				{...rest}
				data-shipping-estimate-part="row"
				mix={mergeMix(
					[raw({ margin: "0", fontSize: "0.8125rem", color: "var(--ui-danger-fg)" })],
					mix,
				)}
			/>
		);
	};
};

/** The ways the order could travel, as `.Option` rows ruled apart. */
ShippingEstimate.Options = function ShippingEstimateOptions(
	handle: Handle<ShippingEstimate.OptionsProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="shipping-estimate-options"
				{...rest}
				mix={mergeMix([raw({ margin: "0", padding: "0", listStyle: "none" })], mix)}
			/>
		);
	};
};

/** One way to travel: the `.Method` over its `.Arrives` date, and the `.Price` at the end. */
ShippingEstimate.Option = function ShippingEstimateOption(
	handle: Handle<ShippingEstimate.OptionProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				data-slot="shipping-estimate-option"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr) auto",
							columnGap: "1rem",
							rowGap: "0.125rem",
							alignItems: "baseline",
							paddingBlock: "0.625rem",
							borderBlockEnd: "1px solid var(--ui-neutral-border)",
							"&:last-child": { borderBlockEnd: "0" },
							[`& > [${PART}=text]`]: { gridColumn: "1", minInlineSize: "0" },
							[`& > [${PART}=price]`]: { gridColumn: "2", gridRow: "1" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The way's name, such as "Standard" or "Express courier". */
ShippingEstimate.Method = function ShippingEstimateMethod(
	handle: Handle<ShippingEstimate.SpanProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="shipping-estimate-method"
				{...rest}
				data-shipping-estimate-part="text"
				mix={mergeMix([raw({ fontWeight: "600", color: "var(--ui-neutral-fg-emphasis)" })], mix)}
			/>
		);
	};
};

/** When it would arrive, such as "Arrives Tue 24 Nov", in small muted type. */
ShippingEstimate.Arrives = function ShippingEstimateArrives(
	handle: Handle<ShippingEstimate.SpanProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="shipping-estimate-arrives"
				{...rest}
				data-shipping-estimate-part="text"
				mix={mergeMix([raw({ fontSize: "0.8125rem", color: "var(--ui-neutral-fg-muted)" })], mix)}
			/>
		);
	};
};

/** What it costs, formatted, or "Free", end-aligned on the name's baseline. */
ShippingEstimate.Price = function ShippingEstimatePrice(
	handle: Handle<ShippingEstimate.SpanProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="shipping-estimate-price"
				{...rest}
				data-shipping-estimate-part="price"
				mix={mergeMix([raw({ fontWeight: "600", fontVariantNumeric: "tabular-nums" })], mix)}
			/>
		);
	};
};
