/**
 * The parts every labeled form field composes: its caption, supporting copy, validation
 * message and leading or trailing addons, plus the scope that hands them the ids their
 * field generated. `TextField`, `DateField`, `TimeField` and `ColorField` attach these as
 * their `.Label`, `.Description`, `.Error`, `.Prefix` and `.Suffix` statics, and `TextField`
 * adds the `.Reveal` button of a password.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { Fragment } from "@remix-run/component";
import { EyeIcon, EyeOffIcon } from "@sdxc/icons";
import { mergeMix } from "@sdxc/u/general";
import { absolute, hidden, insBs, insIe, relative } from "@sdxc/u/layout";
import { bs, is, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { translateY } from "@sdxc/u/transform";

import type { AriaInvalid, FieldColor } from "../utils/resolve-field-wiring.js";

import { REVEAL_PASSWORD_COMMAND, revealPassword } from "../mixins/reveal-password.js";
import { fieldStackLayout } from "../styles/field-stack-layout.js";
import { resolveFieldWiring } from "../utils/resolve-field-wiring.js";

import { Button } from "./button.js";
import { Description } from "./description.js";
import { FieldError } from "./field-error.js";
import { resolveFieldIssue } from "./form.js";
import { Group } from "./group.js";
import { Label } from "./label.js";

/** The `data-slot` prefix a field part falls back to when it renders outside a field. */
const DEFAULT_SLOT = "field";

/**
 * Prop and context types for {@link FieldScope} and the shared field parts.
 */
export namespace FieldScope {
	/**
	 * What a field resolves once for every part: the ids tying a caption, a description,
	 * an error and the addons to the control, and the validation message to show.
	 */
	export interface Context {
		/** The field's own `data-slot`, prefixed onto each part's `data-slot`. */
		slot: string;
		/** The control's `id`, which the caption and the addons point `for` at. */
		controlId?: string;
		/** The caption's `id`, set only when an addon joins the control so the control names itself by it. */
		labelId?: string;
		descriptionId?: string;
		errorId?: string;
		prefixId?: string;
		suffixId?: string;
		/** The message `.Error` shows when written empty: the caller's own, or the enclosing `Form`'s issue for the field's `name`. */
		message?: RemixNode;
	}

	/** Every native `<div>` attribute plus the context the field resolved for its parts. */
	export interface Props extends TagProps<"div"> {
		/** What the parts read; without it they draw unwired, under the default `field` slot. */
		context?: Context;
	}

	/** Every native `<label>` attribute; `for` points at the field's control unless set. */
	export interface LabelProps extends TagProps<"label"> {}

	/** Every native `<p>` attribute; the field's control references it through `aria-describedby`. */
	export interface DescriptionProps extends TagProps<"p"> {}

	/**
	 * Every native `<span>` attribute. `children` is the message; left empty, the part shows
	 * the enclosing `Form`'s issue for the field's `name`, and renders nothing without one.
	 */
	export interface ErrorProps extends TagProps<"span"> {}

	/** Every native `<label>` attribute; `children` is the static text joined to the control. */
	export interface AddonProps extends TagProps<"label"> {
		/** The addon's static text: a currency, a unit, a domain. */
		children: RemixNode;
	}

	/** Every {@link Button} prop the part leaves to the caller, with the name it is announced by. */
	export interface RevealProps extends Omit<
		Button.Props,
		"type" | "variant" | "size" | "hidden" | "command" | "commandfor" | "children" | "aria-pressed"
	> {
		/** What pressing it does, such as "Show password"; it stays the same while pressed. */
		"aria-label": string;
	}
}

/**
 * The stacked host of a labeled field. It publishes the ids and message its field resolved,
 * so each part wires itself to the control wherever the caller writes it.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props and the resolved context.
 * @returns The render function producing the field's host.
 */
export function FieldScope(handle: Handle<FieldScope.Props, FieldScope.Context>) {
	return () => {
		let { context = { slot: DEFAULT_SLOT }, mix, ...rest } = handle.props;
		handle.context.set(context);

		return <div data-slot={context.slot} {...rest} mix={mergeMix(fieldStackLayout(), mix)} />;
	};
}

/**
 * Reads the nearest field's context, falling back to an unwired one so a part rendered on
 * its own still draws.
 *
 * @param handle The part's runtime handle.
 * @returns The field's context, or one carrying only the default slot.
 */
function readFieldContext(handle: Handle<unknown, any>): FieldScope.Context {
	return (
		(handle.context.get(FieldScope) as FieldScope.Context | undefined) ?? { slot: DEFAULT_SLOT }
	);
}

/**
 * The field's caption, pointing `for` at the control so a click focuses it and assistive
 * technology announces it as the control's name.
 *
 * @param handle Runtime handle carrying the host `<label>`'s props.
 * @returns The render function producing the caption's markup.
 * @example
 * <TextField.Label>{t("form.email.label")}</TextField.Label>
 */
export function FieldLabel(handle: Handle<FieldScope.LabelProps>) {
	return () => {
		let context = readFieldContext(handle);

		return (
			<Label
				data-slot={`${context.slot}-label`}
				id={context.labelId}
				htmlFor={context.controlId}
				{...handle.props}
				data-field-part="label"
			/>
		);
	};
}

/**
 * Supporting copy for the field, referenced by the control's `aria-describedby` so it is
 * read after the control's name. Written empty, it renders nothing and describes nothing.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the description's markup, or nothing.
 * @example
 * <TextField.Description>{t("form.password.hint")}</TextField.Description>
 */
export function FieldDescription(handle: Handle<FieldScope.DescriptionProps>) {
	return () => {
		let context = readFieldContext(handle);
		if (!hasContent(handle.props.children)) return null;

		return (
			<Description
				data-slot={`${context.slot}-description`}
				id={context.descriptionId}
				{...handle.props}
				data-field-part="description"
			/>
		);
	};
}

/**
 * The field's validation message. Its presence marks the control `aria-invalid` and adds it
 * to the control's `aria-describedby`; written empty, it shows the enclosing `Form`'s issue
 * for the field's `name`, and renders nothing when there is none.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the message's markup, or nothing.
 * @example
 * <TextField.Error>{t("form.username.tooShort")}</TextField.Error>
 */
export function FieldErrorMessage(handle: Handle<FieldScope.ErrorProps>) {
	return () => {
		let { children, ...rest } = handle.props;
		let context = readFieldContext(handle);
		let message = hasContent(children) ? children : context.message;
		if (!hasContent(message)) return null;

		return (
			<FieldError
				data-slot={`${context.slot}-error`}
				id={context.errorId}
				{...rest}
				data-field-part="error"
			>
				{message}
			</FieldError>
		);
	};
}

/**
 * Static text joined to the control's leading edge as one field, such as a currency or a
 * domain. It describes the control, stays out of its name, and focuses it when clicked;
 * written empty, it renders nothing and leaves the control unjoined.
 *
 * @param handle Runtime handle carrying the host `<label>`'s props.
 * @returns The render function producing the addon's markup.
 * @example
 * <TextField.Prefix>pulse.dev/</TextField.Prefix>
 */
export function FieldPrefix(handle: Handle<FieldScope.AddonProps>) {
	return () => {
		let context = readFieldContext(handle);
		if (!hasContent(handle.props.children)) return null;

		return (
			<Group.Text
				id={context.prefixId}
				htmlFor={context.controlId}
				{...handle.props}
				data-field-part="prefix"
			/>
		);
	};
}

/**
 * Static text joined to the control's trailing edge as one field, such as a unit or a
 * domain suffix. It describes the control and focuses it when clicked; written empty, it
 * renders nothing and leaves the control unjoined.
 *
 * @param handle Runtime handle carrying the host `<label>`'s props.
 * @returns The render function producing the addon's markup.
 * @example
 * <TextField.Suffix>ms</TextField.Suffix>
 */
export function FieldSuffix(handle: Handle<FieldScope.AddonProps>) {
	return () => {
		let context = readFieldContext(handle);
		if (!hasContent(handle.props.children)) return null;

		return (
			<Group.Text
				id={context.suffixId}
				htmlFor={context.controlId}
				{...handle.props}
				data-field-part="suffix"
			/>
		);
	};
}

/**
 * The button at the trailing edge of a password field that shows what was typed and hides it
 * again. It appears once script runs, and the password is hidden again as the form is sent.
 *
 * @param handle Runtime handle carrying the host `<button>`'s props.
 * @returns The render function producing the button's markup.
 * @example
 * <TextField.Reveal aria-label={t("form.password.show")} />
 */
export function FieldReveal(handle: Handle<FieldScope.RevealProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let context = readFieldContext(handle);

		return (
			<Button
				data-slot={`${context.slot}-reveal`}
				{...rest}
				type="button"
				hidden
				variant="ghost"
				size="sm"
				aria-pressed="false"
				commandfor={context.controlId}
				command={REVEAL_PASSWORD_COMMAND}
				data-field-part="reveal"
				mix={mergeMix(
					[
						revealPassword(),
						is(8),
						bs(8),
						p(0),
						absolute(),
						insIe("0.25rem"),
						insBs("50%"),
						translateY("-50%"),
					],
					mix,
				)}
			>
				<EyeIcon size={16} mix={[when('[aria-pressed="true"] > &', hidden())]} />
				<EyeOffIcon size={16} mix={[when('[aria-pressed="false"] > &', hidden())]} />
			</Button>
		);
	};
}

/** What a field reads from its own props to wire its parts to its control. */
export interface FieldWiringInput {
	/** The field's `data-slot`. */
	slot: string;
	/** The parts the caller wrote. */
	children: RemixNode;
	/** The control's `name`, which finds the enclosing `Form`'s issue for it. */
	name?: string;
	color?: FieldColor;
	autoFocus?: boolean;
	ariaInvalid?: AriaInvalid;
}

/** The control attributes and part layout a field derives from {@link wireField}. */
export interface WiredField {
	/** The context the field's {@link FieldScope} publishes. */
	context: FieldScope.Context;
	/** The id, color, focus and aria attributes the control carries. */
	control: {
		id: string;
		color: FieldColor;
		autoFocus: boolean | undefined;
		"aria-invalid": "true" | "grammar" | "spelling" | undefined;
		"aria-labelledby": string | undefined;
		"aria-describedby": string | undefined;
	};
	/** Whether the caller wrote a `.Reveal`, which the control leaves room for at its end. */
	hasReveal: boolean;
	/**
	 * Lays the caller's parts out around the control: the control follows the caption, the
	 * addons join it in a group, a `.Reveal` sits over its end, every other part keeps the caller's order, and a `Form` issue
	 * with no `.Error` written gets one at the end.
	 */
	arrange(control: RemixNode): RemixNode[];
}

/**
 * Resolves a field's wiring from the parts it was given: which ids exist, which message
 * shows, whether the control is invalid and focused, and where each part renders.
 *
 * @param handle The field's runtime handle, whose `id` names the control.
 * @param input The field's slot, parts, name, color, focus and invalid override.
 * @returns The context for the parts, the control's attributes, and the layout.
 */
export function wireField(handle: Handle<unknown, any>, input: FieldWiringInput): WiredField {
	let nodes = flattenParts(input.children);
	let errorPart = nodes.find((node) => isElementOf(node, FieldErrorMessage));
	let explicitError = errorPart ? (errorPart.props.children as RemixNode) : undefined;
	let { errorMessage, isFirstInvalid } = resolveFieldIssue(
		handle,
		input.name,
		hasContent(explicitError) ? explicitError : undefined,
	);
	let hasDescription = nodes.some((node) => isFilledPart(node, FieldDescription));
	let prefixes = nodes.filter((node) => isFilledPart(node, FieldPrefix));
	let suffixes = nodes.filter((node) => isFilledPart(node, FieldSuffix));
	let reveal = nodes.filter((node) => isElementOf(node, FieldReveal));
	let { resolvedColor, resolvedInvalid, descriptionId, errorId, describedBy } = resolveFieldWiring(
		handle.id,
		{
			color: input.color,
			errorMessage,
			description: hasDescription,
			ariaInvalid: input.ariaInvalid,
		},
	);
	let hasAddon = prefixes.length > 0 || suffixes.length > 0;
	let labelId = hasAddon ? `${handle.id}-label` : undefined;
	let prefixId = prefixes.length > 0 ? `${handle.id}-prefix` : undefined;
	let suffixId = suffixes.length > 0 ? `${handle.id}-suffix` : undefined;

	return {
		context: {
			slot: input.slot,
			controlId: handle.id,
			labelId,
			descriptionId,
			errorId,
			prefixId,
			suffixId,
			message: errorMessage,
		},
		control: {
			id: handle.id,
			color: resolvedColor,
			autoFocus: input.autoFocus ?? (isFirstInvalid || undefined),
			"aria-invalid": resolvedInvalid,
			"aria-labelledby": labelId,
			"aria-describedby": [prefixId, suffixId, describedBy].filter(Boolean).join(" ") || undefined,
		},
		hasReveal: reveal.length > 0,
		arrange(control) {
			let grouped = hasAddon ? (
				<Group role="presentation">
					{prefixes}
					{control}
					{suffixes}
				</Group>
			) : (
				control
			);
			let joined =
				reveal.length > 0 ? (
					<div
						data-slot={`${input.slot}-control`}
						mix={[relative(), when("& ::-ms-reveal", hidden())]}
					>
						{grouped}
						{reveal}
					</div>
				) : (
					grouped
				);
			let lastLabel = nodes.reduce<number>(
				(found, node, index) => (isElementOf(node, FieldLabel) ? index : found),
				-1,
			);
			let arranged: RemixNode[] = lastLabel === -1 ? [joined] : [];
			nodes.forEach((node, index) => {
				if (isElementOf(node, FieldPrefix) || isElementOf(node, FieldSuffix)) return;
				if (isElementOf(node, FieldReveal)) return;
				arranged.push(node);
				if (index === lastLabel) arranged.push(joined);
			});
			if (!errorPart && hasContent(errorMessage)) arranged.push(<FieldErrorMessage />);
			return arranged;
		},
	};
}

/**
 * Whether a rendered node is an element of the given component.
 *
 * @param node Any child the caller wrote.
 * @param type The component to match.
 * @returns `true` when `node` is an element whose type is `type`.
 */
function isElementOf(node: unknown, type: unknown): node is { props: Record<string, unknown> } {
	return (
		typeof node === "object" &&
		node !== null &&
		"$rmx" in node &&
		"type" in node &&
		node.type === type
	);
}

/**
 * Whether a node is an element of the given part with something to render, so a part
 * written around an empty value wires no id and joins nothing.
 *
 * @param node Any child the caller wrote.
 * @param type The part to match.
 * @returns `true` when `node` is that part and its children draw something.
 */
function isFilledPart(node: unknown, type: unknown): boolean {
	return isElementOf(node, type) && hasContent(node.props.children);
}

/**
 * The caller's parts as one flat list, through arrays and fragments, so a part written
 * inside `<>…</>` or a mapped list is found and laid out like a direct child.
 *
 * @param node The field's `children`.
 * @returns Every child in document order.
 */
function flattenParts(node: RemixNode): RemixNode[] {
	if (Array.isArray(node)) return node.flatMap((child: RemixNode) => flattenParts(child));
	if (isElementOf(node, Fragment)) return flattenParts(node.props.children as RemixNode);
	return [node];
}

/**
 * Whether a node renders anything: `null`, `undefined`, booleans, the empty string and
 * arrays of those render nothing.
 *
 * @param node A message or a part's children.
 * @returns `true` when the node draws something.
 */
function hasContent(node: unknown): boolean {
	if (Array.isArray(node)) return node.some((child) => hasContent(child));
	return node !== null && node !== undefined && typeof node !== "boolean" && node !== "";
}
