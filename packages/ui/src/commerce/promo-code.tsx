/**
 * The promo code box of a cart or checkout, as parts: a "Have a promo code?" disclosure
 * holding a POST form with one field, the server's error under it, and every code already
 * applied as a chip with its own remove button. It needs no script; the server answers each post.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { ChevronDownIcon, TagIcon, XIcon } from "@sdxc/icons";
import { mergeMix, raw } from "@sdxc/u/general";
import { motionReduce } from "@sdxc/u/responsive";

import { Button } from "../components/button.js";
import { Input } from "../components/input.js";

/** The marker attribute the form's layout selects its parts by. */
const PART = "data-promo-code-part";

/** What a part reads when no box surrounds it. */
const DEFAULT_CONTEXT: PromoCode.Context = {
	inputId: "promo-code-field",
	errorId: "promo-code-error",
	invalid: false,
};

/** Prop types for {@link PromoCode} and its parts. */
export namespace PromoCode {
	/** Props accepted by {@link PromoCode}; the host is a `<div>`. */
	export interface Props extends TagProps<"div"> {
		/** The server refused the code: the field is marked invalid and described by the `.Error`. */
		invalid?: boolean;
	}

	/** What the box shares with its parts. */
	export interface Context {
		inputId: string;
		errorId: string;
		invalid: boolean;
	}

	/** Every native `<ul>` attribute. */
	export interface AppliedProps extends TagProps<"ul"> {}

	/** Props accepted by {@link PromoCode.Code}; the children say what it does, such as "10% off". */
	export interface CodeProps extends TagProps<"li"> {
		code: string;
		/** The POST form that takes the code off. */
		action: string;
		/** Hidden fields the removal posts, such as the code. */
		fields?: Record<string, string>;
		/** The remove button's name, followed by the code, such as "Remove". */
		removeLabel: string;
	}

	/** Every native `<details>` attribute; open it while the reader has a code typed or refused. */
	export interface DetailsProps extends TagProps<"details"> {}

	/** Every native `<summary>` attribute; the children are its words, such as "Have a promo code?". */
	export interface ToggleProps extends TagProps<"summary"> {}

	/** Props accepted by {@link PromoCode.Form}; the host is a `<form method="post">`. */
	export interface FormProps extends Omit<TagProps<"form">, "method" | "action"> {
		/** Where the code posts. */
		action: string;
		/** Hidden fields the post carries, such as the page to return to. */
		fields?: Record<string, string>;
	}

	/** Every native `<label>` attribute. */
	export interface LabelProps extends TagProps<"label"> {}

	/** Every {@link Input} prop; `name` defaults to "code". */
	export type InputProps = Input.Props;

	/** Every {@link Button} prop; the children are its words, such as "Apply". */
	export interface ApplyProps extends Button.Props {}

	/** Every native `<p>` attribute; the children say why the server refused the code. */
	export interface ErrorProps extends TagProps<"p"> {}
}

/** Writes each entry of `fields` as a hidden input. */
function HiddenFields(handle: Handle<{ fields?: Record<string, string> }>) {
	return () => (
		<>
			{Object.entries(handle.props.fields ?? {}).map(([name, value]) => (
				<input type="hidden" name={name} value={value} />
			))}
		</>
	);
}

/**
 * Reads the nearest box's ids and state, or the defaults when a part renders alone.
 *
 * @param handle Runtime handle of the part performing the lookup.
 */
function readBox(handle: Handle<unknown, any>): PromoCode.Context {
	return (handle.context.get(PromoCode) as PromoCode.Context | undefined) ?? DEFAULT_CONTEXT;
}

/**
 * Renders the box, stacking its parts: usually the `.Applied` codes, then the `.Details`
 * disclosure holding the `.Form`. Open the disclosure whenever the reader has typed a code or
 * the server refused one, so a failed post lands on the field with its error showing.
 *
 * @example
 * <PromoCode invalid={state.error !== undefined}>
 * 	<PromoCode.Details open={state.error !== undefined}>
 * 		<PromoCode.Toggle>Have a promo code?</PromoCode.Toggle>
 * 		<PromoCode.Form action="/cart/promo">
 * 			<PromoCode.Label>Promo code</PromoCode.Label>
 * 			<PromoCode.Input value={state.code} />
 * 			<PromoCode.Apply>Apply</PromoCode.Apply>
 * 			<PromoCode.Error>{state.error}</PromoCode.Error>
 * 		</PromoCode.Form>
 * 	</PromoCode.Details>
 * </PromoCode>
 */
export function PromoCode(handle: Handle<PromoCode.Props, PromoCode.Context>) {
	return () => {
		let { id, invalid = false, mix, ...rest } = handle.props;
		let base = id ?? handle.id;
		handle.context.set({ inputId: `${base}-field`, errorId: `${base}-error`, invalid });
		return (
			<div
				data-slot="promo-code"
				{...rest}
				id={id}
				mix={mergeMix([raw({ display: "grid", gap: "0.75rem" })], mix)}
			/>
		);
	};
}

/** The codes the cart already carries, as a wrapping row of `.Code` chips. */
PromoCode.Applied = function PromoCodeApplied(handle: Handle<PromoCode.AppliedProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="promo-code-applied"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexWrap: "wrap",
							gap: "0.5rem",
							margin: "0",
							padding: "0",
							listStyle: "none",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One applied code as a chip: a tag icon, the code in bold, what it does, and a remove button
 * posting its own form, named "Remove WALLS10".
 *
 * @example <PromoCode.Code code="WALLS10" action="/cart/promo/remove" removeLabel="Remove">10% off prints</PromoCode.Code>
 */
PromoCode.Code = function PromoCodeCode(handle: Handle<PromoCode.CodeProps>) {
	return () => {
		let { action, children, code, fields, mix, removeLabel, ...rest } = handle.props;
		return (
			<li
				data-slot="promo-code-code"
				{...rest}
				data-code={code}
				mix={mergeMix(
					[
						raw({
							display: "inline-flex",
							alignItems: "center",
							gap: "0.375rem",
							paddingInlineStart: "0.625rem",
							borderRadius: "999px",
							fontSize: "0.8125rem",
							color: "var(--ui-success-fg-emphasis, var(--ui-success-fg))",
							backgroundColor: "var(--ui-success-bg-tint)",
							"& > svg": { flex: "none", inlineSize: "0.875rem", blockSize: "0.875rem" },
						}),
					],
					mix,
				)}
			>
				<TagIcon aria-hidden="true" />
				<span>
					<strong mix={[raw({ fontWeight: "700", letterSpacing: "0.02em" })]}>{code}</strong>{" "}
					<span>{children}</span>
				</span>
				<form method="post" action={action} mix={[raw({ display: "contents" })]}>
					<HiddenFields fields={fields} />
					<button
						type="submit"
						aria-label={`${removeLabel} ${code}`}
						mix={[
							raw({
								display: "inline-grid",
								placeItems: "center",
								inlineSize: "1.75rem",
								blockSize: "1.75rem",
								padding: "0",
								border: "0",
								borderRadius: "999px",
								color: "inherit",
								backgroundColor: "transparent",
								cursor: "pointer",
								"& > svg": { inlineSize: "0.875rem", blockSize: "0.875rem" },
								"&:hover": { backgroundColor: "var(--ui-success-bg-tint-hover)" },
								"&:focus-visible": {
									outline: "2px solid var(--ui-brand-ring)",
									outlineOffset: "-2px",
								},
							}),
						]}
					>
						<XIcon aria-hidden="true" />
					</button>
				</form>
			</li>
		);
	};
};

/** The disclosure holding the `.Toggle` and the `.Form`; its chevron turns while open. */
PromoCode.Details = function PromoCodeDetails(handle: Handle<PromoCode.DetailsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<details
				data-slot="promo-code-details"
				{...rest}
				mix={mergeMix([raw({ "&[open] > summary svg": { rotate: "180deg" } })], mix)}
			/>
		);
	};
};

/** The disclosure's summary: its words and a chevron. */
PromoCode.Toggle = function PromoCodeToggle(handle: Handle<PromoCode.ToggleProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<summary
				data-slot="promo-code-toggle"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "inline-flex",
							alignItems: "center",
							gap: "0.375rem",
							minBlockSize: "2.75rem",
							fontSize: "0.875rem",
							fontWeight: "600",
							color: "var(--ui-neutral-fg-emphasis)",
							cursor: "pointer",
							listStyle: "none",
							"&::-webkit-details-marker": { display: "none" },
							"& > svg": {
								inlineSize: "1rem",
								blockSize: "1rem",
								transition: "rotate 160ms ease",
							},
							"&:focus-visible": {
								outline: "2px solid var(--ui-brand-ring)",
								outlineOffset: "2px",
								borderRadius: "0.25rem",
							},
						}),
						motionReduce(raw({ "& > svg": { transition: "none" } })),
					],
					mix,
				)}
			>
				{children}
				<ChevronDownIcon aria-hidden="true" />
			</summary>
		);
	};
};

/**
 * The POST form for a new code: the `.Label` across the top, the `.Input` and `.Apply`
 * button side by side, and the `.Error` under them.
 */
PromoCode.Form = function PromoCodeForm(handle: Handle<PromoCode.FormProps>) {
	return () => {
		let { action, children, fields, mix, ...rest } = handle.props;
		return (
			<form
				data-slot="promo-code-form"
				{...rest}
				method="post"
				action={action}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr) auto",
							columnGap: "0.5rem",
							rowGap: "0.375rem",
							paddingBlockStart: "0.25rem",
							[`& > [${PART}=row]`]: { gridColumn: "1 / -1" },
						}),
					],
					mix,
				)}
			>
				<HiddenFields fields={fields} />
				{children}
			</form>
		);
	};
};

/** The field's label, such as "Promo code". */
PromoCode.Label = function PromoCodeLabel(handle: Handle<PromoCode.LabelProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let box = readBox(handle);
		return (
			<label
				htmlFor={box.inputId}
				data-slot="promo-code-label"
				{...rest}
				data-promo-code-part="row"
				mix={mergeMix([raw({ fontSize: "0.8125rem", color: "var(--ui-neutral-fg-muted)" })], mix)}
			/>
		);
	};
};

/** The code field, marked invalid and described by the `.Error` while the box is `invalid`. */
PromoCode.Input = function PromoCodeInput(handle: Handle<PromoCode.InputProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let box = readBox(handle);
		return (
			<Input
				id={box.inputId}
				name="code"
				autocomplete="off"
				autocapitalize="characters"
				spellcheck={false}
				data-slot="promo-code-input"
				{...rest}
				aria-invalid={box.invalid ? "true" : undefined}
				aria-describedby={box.invalid ? box.errorId : undefined}
				mix={mergeMix([raw({ minInlineSize: "0" })], mix)}
			/>
		);
	};
};

/** The submit button beside the field. */
PromoCode.Apply = function PromoCodeApply(handle: Handle<PromoCode.ApplyProps>) {
	return () => (
		<Button type="submit" variant="outline" data-slot="promo-code-apply" {...handle.props} />
	);
};

/** Why the server refused the code, in the danger colour; the field points to it. */
PromoCode.Error = function PromoCodeError(handle: Handle<PromoCode.ErrorProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let box = readBox(handle);
		return (
			<p
				id={box.errorId}
				data-slot="promo-code-error"
				{...rest}
				data-promo-code-part="row"
				mix={mergeMix(
					[raw({ margin: "0", fontSize: "0.8125rem", color: "var(--ui-danger-fg)" })],
					mix,
				)}
			/>
		);
	};
};
