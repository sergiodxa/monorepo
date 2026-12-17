/**
 * The order a product listing is sorted in, as parts: a labelled native select that submits
 * its form the moment the shopper picks an order. It may sit outside that form by naming it, and
 * without script a small button beside it submits instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";

import { Select } from "../components/select.js";

import { AutoSubmit } from "./facet-filters.js";

/** What a part reads when no sort select surrounds it. */
const DEFAULT_CONTEXT: SortSelect.Context = { selectId: "sort-select", form: undefined };

/** Prop types for {@link SortSelect} and its parts. */
export namespace SortSelect {
	/** Props accepted by {@link SortSelect}; the host is a `<div>`. */
	export interface Props extends TagProps<"div"> {
		/** The id of the form the select and its button belong to, when they sit outside it. */
		form?: string;
	}

	/** What the row shares with its parts. */
	export interface Context {
		selectId: string;
		form: string | undefined;
	}

	/** Every native `<label>` attribute. */
	export interface LabelProps extends TagProps<"label"> {}

	/** Every {@link Select} prop; the children are `Select.Option`s, the current order `selected`. */
	export interface SelectProps extends Select.Props {}

	/** Every native `<button>` attribute; the children are its words, "Apply" when unset. */
	export interface SubmitProps extends TagProps<"button"> {}
}

/**
 * Reads the nearest row's ids, or the defaults when a part renders alone.
 *
 * @param handle Runtime handle of the part performing the lookup.
 */
function readRow(handle: Handle<unknown, any>): SortSelect.Context {
	return (handle.context.get(SortSelect) as SortSelect.Context | undefined) ?? DEFAULT_CONTEXT;
}

/**
 * Renders the parts in a row with the island that submits on change, which hides a `.Submit`
 * once script runs.
 *
 * @example
 * <SortSelect form="filters">
 * 	<SortSelect.Label>Sort by</SortSelect.Label>
 * 	<SortSelect.Select name="sort"><Select.Option value="new" selected>Newest</Select.Option><Select.Option value="price">Price: low to high</Select.Option></SortSelect.Select>
 * 	<SortSelect.Submit>Apply</SortSelect.Submit>
 * </SortSelect>
 */
export function SortSelect(handle: Handle<SortSelect.Props, SortSelect.Context>) {
	return () => {
		let { children, form, mix, ...rest } = handle.props;
		handle.context.set({ selectId: `${handle.id}-select`, form });
		return (
			<div
				data-slot="sort-select"
				{...rest}
				mix={mergeMix([raw({ display: "inline-flex", alignItems: "center", gap: "0.5rem" })], mix)}
			>
				{children}
				<AutoSubmit />
			</div>
		);
	};
}

/** The visible label, such as "Sort by", in muted type. */
SortSelect.Label = function SortSelectLabel(handle: Handle<SortSelect.LabelProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<label
				for={readRow(handle).selectId}
				data-slot="sort-select-label"
				{...rest}
				mix={mergeMix(
					[raw({ flexShrink: "0", fontSize: "0.875rem", color: "var(--ui-neutral-fg-muted)" })],
					mix,
				)}
			/>
		);
	};
};

/** The native select of orders; picking one submits its form once script runs. */
SortSelect.Select = function SortSelectSelect(handle: Handle<SortSelect.SelectProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let row = readRow(handle);
		return (
			<Select
				id={row.selectId}
				form={row.form}
				data-slot="sort-select-select"
				{...rest}
				mix={mergeMix([raw({ inlineSize: "auto" })], mix)}
			/>
		);
	};
};

/** The button that submits without script; it hides once the island submits on change. */
SortSelect.Submit = function SortSelectSubmit(handle: Handle<SortSelect.SubmitProps>) {
	return () => {
		let { children = "Apply", mix, ...rest } = handle.props;
		return (
			<button
				type="submit"
				form={readRow(handle).form}
				data-slot="sort-select-submit"
				{...rest}
				data-auto-submit-hide=""
				mix={mergeMix(
					[
						raw({
							minBlockSize: "2.5rem",
							paddingInline: "0.875rem",
							border: "0",
							borderRadius: "var(--ui-radius-md, 0.5rem)",
							font: "inherit",
							fontSize: "0.875rem",
							fontWeight: "600",
							color: "var(--ui-neutral-fg-emphasis)",
							backgroundColor: "var(--ui-neutral-bg-tint)",
							cursor: "pointer",
						}),
					],
					mix,
				)}
			>
				{children}
			</button>
		);
	};
};
