/**
 * Label/value rows for one record's properties, as a `<dl>` of parts: a fixed label column
 * beside each value that stacks once its container narrows, empty values named in words, and
 * an editable value that opens an anchored native popover holding the app's own form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { ChevronDownIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded, transition } from "@sdxc/u/effects";
import { cursor, raw, mergeMix } from "@sdxc/u/general";
import { container, flex, gap, grid, items, justify, shrink, vstack } from "@sdxc/u/layout";
import { is, m, minBs, minIs, p, pb, pi } from "@sdxc/u/size";
import { focusVisible, hover } from "@sdxc/u/state";
import { leading, tabularNums, text, textAlign, weight } from "@sdxc/u/typography";

import { Popover } from "./popover.js";

/** Container the list names, so its rows stack against the list's own width. */
const PROPERTY_LIST_CONTAINER = "ui-property-list";

/** Layout a list takes when `variant` is left unset. */
const DEFAULT_VARIANT: PropertyList.Variant = "rows";

/** Shown for a value the caller leaves empty and names no empty text for. */
const DEFAULT_EMPTY = "—";

/**
 * Prop types for {@link PropertyList} and its compound parts.
 */
export namespace PropertyList {
	/**
	 * `"rows"` sets each label beside its value in a ruled-free column; `"tiles"` sets each
	 * property in its own bordered tile, two to a row, for a record's headline figures.
	 */
	export type Variant = "rows" | "tiles";

	/** What {@link PropertyList} shares with its items. */
	export interface Context {
		variant: Variant;
	}

	/** Every native `<dl>` attribute, plus the layout variant. */
	export interface Props extends TagProps<"dl"> {
		/** @default {@link DEFAULT_VARIANT} */
		variant?: Variant;
	}

	/** Every native `<div>` attribute; a {@link PropertyList.Label} and a {@link PropertyList.Value} go inside. */
	export interface ItemProps extends TagProps<"div"> {}

	/** Every native `<dt>` attribute. */
	export interface LabelProps extends TagProps<"dt"> {}

	/** Every native `<dd>` attribute. */
	export interface ValueProps extends TagProps<"dd"> {}

	/** Every native `<span>` attribute. */
	export interface EmptyProps extends TagProps<"span"> {}

	/**
	 * Every native `<button>` attribute, with the `popovertarget` naming the popover it opens,
	 * plus what the button does, read before the current value.
	 */
	export interface EditProps extends Omit<TagProps<"button">, "type"> {
		popovertarget: string;
		/** What the button does, such as "Edit assignee", read before the value it holds. */
		label: string;
	}

	/** Every {@link Popover} prop but its placement and role, with the `id` an edit button opens. */
	export interface PopoverProps extends Omit<Popover.Props, "placement" | "role"> {
		id: string;
	}
}

/**
 * Whether `node` renders nothing a reader would see, which is when the row shows its
 * named empty value instead.
 *
 * @param node The value a row was given.
 * @returns `true` for `null`, `undefined`, `false`, `""` and a list of those.
 */
function isEmptyValue(node: RemixNode | undefined): boolean {
	if (node === null || node === undefined || node === false || node === "") return true;
	if (Array.isArray(node)) return node.every((child) => isEmptyValue(child));
	return false;
}

/**
 * Renders the `<dl>`. Each item is a `<div>` grouping one `<dt>` and one `<dd>`, which
 * keeps the label/value pairing in the accessibility tree; the list measures itself as a
 * container, so rows stack in a narrow side pane at any viewport width.
 *
 * @param handle Runtime handle carrying the `<dl>`'s props and providing the variant.
 * @returns The render function producing the list's markup.
 * @example
 * <PropertyList>
 * 	<PropertyList.Item>
 * 		<PropertyList.Label>Status</PropertyList.Label>
 * 		<PropertyList.Value><Badge color="success">Up</Badge></PropertyList.Value>
 * 	</PropertyList.Item>
 * 	<PropertyList.Item>
 * 		<PropertyList.Label>Reviewers</PropertyList.Label>
 * 		<PropertyList.Value><PropertyList.Empty>No reviews</PropertyList.Empty></PropertyList.Value>
 * 	</PropertyList.Item>
 * </PropertyList>
 */
export function PropertyList(handle: Handle<PropertyList.Props, PropertyList.Context>) {
	return () => {
		let { variant, mix, ...rest } = handle.props;
		let resolved = variant ?? DEFAULT_VARIANT;
		handle.context.set({ variant: resolved });

		return (
			<dl
				data-slot="property-list"
				data-variant={resolved}
				{...rest}
				mix={mergeMix(
					[
						m(0),
						is("100%"),
						container(PROPERTY_LIST_CONTAINER),
						text("sm"),
						resolved === "tiles"
							? [
									grid(),
									gap(2),
									/**
									 * Each tile claims at least half the row, so two fit side by side once
									 * both reach 9rem and a narrower list falls back to one column.
									 */
									raw({
										gridTemplateColumns:
											"repeat(auto-fit, minmax(max(9rem, calc(50% - 0.25rem)), 1fr))",
									}),
								]
							: vstack({ gap: 0 }),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * One property. In the rows variant the label column holds `--ui-property-list-label-width`
 * (9rem) from a 22rem container up and stacks over the value below that; in tiles each property
 * is its own bordered tile.
 *
 * @param handle Runtime handle carrying the group `<div>`'s props.
 * @returns The render function producing the row.
 */
PropertyList.Item = function PropertyListItem(handle: Handle<PropertyList.ItemProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let tiles = variantOf(handle) === "tiles";

		return (
			<div
				data-slot="property"
				{...rest}
				mix={mergeMix(
					tiles
						? [
								vstack({ gap: 1 }),
								p(3),
								rounded("md"),
								border({ color: "neutral.border", width: 1 }),
							]
						: [
								grid(),
								pb(1),
								items("baseline"),
								raw({ position: "relative" }),
								/**
								 * The stacked and side-by-side tracks live in one rule, so the label column
								 * holds at its width whatever order the stylesheet layers land in.
								 */
								raw({
									gridTemplateColumns: "minmax(0, 1fr)",
									rowGap: "0.125rem",
									[`@container ${PROPERTY_LIST_CONTAINER} (min-width: 22rem)`]: {
										gridTemplateColumns: "var(--ui-property-list-label-width, 9rem) minmax(0, 1fr)",
										columnGap: "1rem",
									},
								}),
							],
					mix,
				)}
			/>
		);
	};
};

/**
 * The property's name, muted, and smaller in a tile.
 *
 * @param handle Runtime handle carrying the host `<dt>`'s props.
 * @returns The render function producing the label.
 */
PropertyList.Label = function PropertyListLabel(handle: Handle<PropertyList.LabelProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let tiles = variantOf(handle) === "tiles";
		return (
			<dt
				data-slot="property-label"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						minIs(0),
						fg("neutral.muted"),
						tiles ? text("xs") : text("sm"),
						leading("1.25rem"),
						pb(tiles ? 0 : 1.5),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The value: text, a link, a badge, an avatar with a name, or a {@link PropertyList.Edit}. A
 * value left empty reads as an em dash; write a {@link PropertyList.Empty} to name it in words.
 *
 * @param handle Runtime handle carrying the host `<dd>`'s props.
 * @returns The render function producing the value.
 */
PropertyList.Value = function PropertyListValue(handle: Handle<PropertyList.ValueProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let tiles = variantOf(handle) === "tiles";
		return (
			<dd
				data-slot="property-value"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						minIs(0),
						flex(),
						items("center"),
						gap(1.5),
						raw({ flexWrap: "wrap" }),
						minBs("2rem"),
						tabularNums(),
						tiles ? [text("lg"), weight("semibold")] : null,
					],
					mix,
				)}
			>
				{isEmptyValue(children) ? (
					<PropertyList.Empty>{DEFAULT_EMPTY}</PropertyList.Empty>
				) : (
					children
				)}
			</dd>
		);
	};
};

/**
 * What an empty value says, in muted words such as "None" or "No reviews".
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the words.
 */
PropertyList.Empty = function PropertyListEmpty(handle: Handle<PropertyList.EmptyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <span data-slot="property-empty" {...rest} mix={mergeMix([fg("neutral.muted")], mix)} />;
	};
};

/**
 * Makes a value editable in place: a full-width button naming its action before the current
 * value, its chevron on the label's row while the label stacks, opening the popover its
 * `popovertarget` names, which it anchors under the row as that popover's invoker.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the button.
 * @example
 * <PropertyList.Value>
 * 	<PropertyList.Edit popovertarget="edit-assignee" label="Edit assignee">{assignee.name}</PropertyList.Edit>
 * 	<PropertyList.Popover id="edit-assignee" aria-label="Edit assignee"><AssigneeForm /></PropertyList.Popover>
 * </PropertyList.Value>
 */
PropertyList.Edit = function PropertyListEdit(handle: Handle<PropertyList.EditProps>) {
	return () => {
		let { label, children, mix, ...rest } = handle.props;
		let labelRow = variantOf(handle) !== "tiles";

		return (
			<button
				type="button"
				data-slot="property-edit"
				aria-haspopup="dialog"
				{...rest}
				mix={mergeMix(
					[
						flex(),
						items("center"),
						justify("between"),
						gap(1.5),
						is("full"),
						minBs("2rem"),
						pi(2),
						raw({
							marginInline: "-0.5rem",
							inlineSize: "calc(100% + 1rem)",
							paddingBlock: "0.25rem",
						}),
						rounded("md"),
						border({ color: "transparent", width: 0 }),
						bg("transparent"),
						fg(),
						text("sm"),
						textAlign("start"),
						cursor("pointer"),
						transition("background-color"),
						hover(bg("neutral.tint")),
						focusVisible(outline({ color: "brand.ring", width: 2, offset: -2 })),
					],
					mix,
				)}
			>
				<span mix={[flex(), items("center"), gap(1.5), raw({ flexWrap: "wrap" }), minIs(0)]}>
					<span mix={[visuallyHidden()]}>{`${label}: `}</span>
					{children}
				</span>
				<span
					aria-hidden="true"
					mix={[
						flex(),
						items("center"),
						shrink(0),
						raw({ alignSelf: "flex-start", blockSize: "1.5rem" }),
						labelRow
							? raw({
									position: "absolute",
									insetBlockStart: "0.625rem",
									insetInlineEnd: 0,
									blockSize: "1.25rem",
									[`@container ${PROPERTY_LIST_CONTAINER} (min-width: 22rem)`]: {
										position: "static",
										blockSize: "1.5rem",
									},
								})
							: null,
					]}
				>
					<ChevronDownIcon size={14} mix={[fg("neutral.muted")]} />
				</span>
			</button>
		);
	};
};

/**
 * The popover a {@link PropertyList.Edit} opens, under its row, holding the app's form, its
 * described options and its submit. Any other popover with the same `id`, such as a
 * `FilterMenu.Popover` picker, works in its place.
 *
 * @param handle Runtime handle carrying the popover's props.
 * @returns The render function producing the popover.
 */
PropertyList.Popover = function PropertyListPopover(handle: Handle<PropertyList.PopoverProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<Popover
				placement="bottom-start"
				role="dialog"
				data-slot="property-popover"
				{...rest}
				mix={[p(3), is("min(20rem, calc(100vw - 2rem))"), text("sm"), mix]}
			/>
		);
	};
};

/**
 * The list's variant as a part reads it, the default for a part rendered alone.
 *
 * @param handle The part's runtime handle.
 * @returns The nearest list's variant.
 */
function variantOf(handle: Handle<object>): PropertyList.Variant {
	let context = handle.context.get(PropertyList) as PropertyList.Context | undefined;
	return context?.variant ?? DEFAULT_VARIANT;
}
