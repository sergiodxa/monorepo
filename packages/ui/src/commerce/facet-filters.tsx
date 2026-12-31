/**
 * The filters beside a product listing as one GET form: collapsible groups of checkboxes
 * with counts, switches, a price range with buckets, and the applied filters as removable
 * chips. It submits with an Apply button; once script runs, each change submits on its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, MixinFactory, Props as TagProps } from "@remix-run/component";

import { clientEntry, createMixin } from "@remix-run/component";
import { ChevronDownIcon, XIcon } from "@sdxc/icons";
import { mergeMix, raw } from "@sdxc/u/general";
import { motionReduce } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

/** Marks a control that only matters without script, such as an Apply button. */
const NO_SCRIPT_ATTRIBUTE = "data-auto-submit-hide";

/** Marks a form already submitting on change, so a second marker inside it adds no listener. */
const LIVE_ATTRIBUTE = "data-auto-submit";

/** Prop types for {@link FacetFilters} and its compound parts. */
export namespace FacetFilters {
	/** Props accepted by {@link FacetFilters}; the host is a `<form method="get">`. */
	export interface Props extends Omit<TagProps<"form">, "method" | "action"> {
		/** The listing page the filters submit to. */
		action: string;
		/** Query fields the form carries unchanged, such as the search and the sort. */
		keep?: Record<string, string>;
	}

	/** Every native `<button>` attribute; the children are its words, such as "Apply". */
	export interface ApplyProps extends TagProps<"button"> {}

	/** Every native `<details>` attribute; a group starts open unless `open` is false. */
	export interface GroupProps extends TagProps<"details"> {}

	/** Every native `<summary>` attribute; the children are the group's name. */
	export interface TitleProps extends TagProps<"summary"> {}

	/** Every native `<div>` attribute. */
	export interface OptionsProps extends TagProps<"div"> {}

	/** Props accepted by {@link FacetFilters.Check}; the children are the value's name. */
	export interface CheckProps extends Omit<TagProps<"label">, "name"> {
		name: string;
		value: string;
		/** How many results this value has with the other filters applied. */
		count: number;
		checked?: boolean;
		/** A colour dot before the name, as any CSS colour or gradient. */
		swatch?: string;
	}

	/** Props accepted by {@link FacetFilters.Toggle}; the children are the filter's name. */
	export interface ToggleProps extends Omit<TagProps<"label">, "name"> {
		/** The field that posts `1` while on. */
		name: string;
		count: number;
		checked?: boolean;
	}

	/** Every native `<div>` attribute. */
	export interface RangeProps extends TagProps<"div"> {}

	/** Props accepted by {@link FacetFilters.Bound}; the children are its label, such as "Min". */
	export interface BoundProps extends Omit<TagProps<"label">, "name"> {
		name: string;
		value?: number | null;
		/** A symbol before the figure, such as "$". */
		prefix?: string;
	}

	/** Every native `<ul>` attribute. */
	export interface BucketsProps extends TagProps<"ul"> {}

	/** Props accepted by {@link FacetFilters.Bucket}; the children are the range, such as "Under $25". */
	export type BucketProps = TagProps<"a"> & {
		/** The listing with this range applied. */
		href: string;
		count: number;
		selected?: boolean;
	};

	/** Every native `<ul>` attribute; name the row with `aria-label`, such as "Applied filters". */
	export interface AppliedProps extends TagProps<"ul"> {}

	/** Props accepted by {@link FacetFilters.Chip}; the children are the filter's name. */
	export type ChipProps = TagProps<"a"> & {
		/** The listing without this filter. */
		href: string;
	};

	/** Props {@link AutoSubmit} serializes for hydration; it reads its place in the page. */
	export type AutoSubmitProps = Record<never, never>;
}

/** The focus ring every control in the filters draws. */
function focusRing() {
	return when(
		"&:focus-visible",
		raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" }),
	);
}

/**
 * Renders the form: the kept fields and the island, then the parts in the order written,
 * usually the groups followed by an `.Apply` button that hides once {@link AutoSubmit} takes
 * over submitting.
 *
 * @example
 * <FacetFilters action="/shop" keep={{ sort: "new" }}>
 * 	<FacetFilters.Group><FacetFilters.Title>Colour</FacetFilters.Title><FacetFilters.Options>…</FacetFilters.Options></FacetFilters.Group>
 * 	<FacetFilters.Apply>Apply</FacetFilters.Apply>
 * </FacetFilters>
 */
export function FacetFilters(handle: Handle<FacetFilters.Props>) {
	return () => {
		let { action, children, keep = {}, mix, ...rest } = handle.props;
		return (
			<form
				data-slot="facet-filters"
				{...rest}
				method="get"
				action={action}
				mix={mergeMix([raw({ display: "grid", gap: "0" })], mix)}
			>
				{Object.entries(keep).map(([name, value]) => (
					<input type="hidden" name={name} value={value} />
				))}
				<AutoSubmit />
				{children}
			</form>
		);
	};
}

/**
 * The submit button a page without script needs; it hides once {@link AutoSubmit} submits
 * on each change.
 *
 * @example <FacetFilters.Apply>Apply</FacetFilters.Apply>
 */
FacetFilters.Apply = function FacetFiltersApply(handle: Handle<FacetFilters.ApplyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<button
				type="submit"
				data-slot="facet-filters-apply"
				{...rest}
				data-auto-submit-hide=""
				mix={mergeMix(
					[
						raw({
							justifySelf: "start",
							marginBlockStart: "1rem",
							minBlockSize: "2.5rem",
							paddingInline: "1.25rem",
							border: "0",
							borderRadius: "999px",
							font: "inherit",
							fontWeight: "600",
							color: "var(--ui-neutral-fg-on-solid)",
							backgroundColor: "var(--ui-neutral-bg-solid)",
							cursor: "pointer",
						}),
						when("&[hidden]", raw({ display: "none" })),
						focusRing(),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A group as a `<details>`, open unless `open` is false, holding a `.Title` row and the
 * `.Options` under it; the title's chevron turns while the group is open.
 *
 * @example
 * <FacetFilters.Group>
 * 	<FacetFilters.Title>Size</FacetFilters.Title>
 * 	<FacetFilters.Options>…</FacetFilters.Options>
 * </FacetFilters.Group>
 */
FacetFilters.Group = function FacetFiltersGroup(handle: Handle<FacetFilters.GroupProps>) {
	return () => {
		let { mix, open = true, ...rest } = handle.props;
		return (
			<details
				data-slot="facet-filters-group"
				{...rest}
				open={open}
				mix={mergeMix(
					[
						raw({
							borderBlockEnd: "1px solid var(--ui-neutral-border)",
							"&[open] [data-slot='facet-filters-chevron']": { rotate: "180deg" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The group's summary row: its name and a chevron at the end. */
FacetFilters.Title = function FacetFiltersTitle(handle: Handle<FacetFilters.TitleProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<summary
				data-slot="facet-filters-title"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							alignItems: "center",
							justifyContent: "space-between",
							gap: "0.75rem",
							minBlockSize: "2.75rem",
							fontSize: "0.875rem",
							fontWeight: "650",
							color: "var(--ui-neutral-fg-emphasis)",
							listStyle: "none",
							cursor: "pointer",
							"&::-webkit-details-marker": { display: "none" },
						}),
						focusRing(),
					],
					mix,
				)}
			>
				{children}
				<span
					data-slot="facet-filters-chevron"
					mix={[
						raw({ display: "inline-grid", transition: "rotate 160ms ease" }),
						motionReduce(raw({ transition: "none" })),
					]}
				>
					<ChevronDownIcon size={16} aria-hidden="true" />
				</span>
			</summary>
		);
	};
};

/** The rows a group reveals, such as `.Check`s, `.Toggle`s or a `.Range`. */
FacetFilters.Options = function FacetFiltersOptions(handle: Handle<FacetFilters.OptionsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="facet-filters-options"
				{...rest}
				mix={mergeMix(
					[raw({ display: "grid", gap: "0.125rem", paddingBlockEnd: "0.875rem" })],
					mix,
				)}
			/>
		);
	};
};

/** A row of a group: control, label and count, at least 36px tall. */
function rowStyles() {
	return [
		raw({
			display: "grid",
			gridTemplateColumns: "auto minmax(0, 1fr) auto",
			alignItems: "center",
			gap: "0.625rem",
			minBlockSize: "2.25rem",
			fontSize: "0.875rem",
			color: "var(--ui-neutral-fg)",
			cursor: "pointer",
			"& input": { margin: "0", accentColor: "var(--ui-neutral-fg-emphasis)" },
		}),
		when("&[data-empty]", raw({ color: "var(--ui-neutral-fg-muted)" })),
		when("&:has(input:disabled)", raw({ cursor: "not-allowed", opacity: "0.55" })),
	];
}

/** A result count at a row's end, in tabular figures so a column of counts lines up. */
function Count(handle: Handle<{ value: number }>) {
	return () => (
		<span
			data-slot="facet-filters-count"
			mix={[
				raw({
					fontSize: "0.8125rem",
					fontVariantNumeric: "tabular-nums",
					color: "var(--ui-neutral-fg-muted)",
				}),
			]}
		>
			{handle.props.value}
		</span>
	);
}

/**
 * Renders a checkbox row. A value with no results stays enabled while checked, so the
 * shopper can still clear it, and is disabled otherwise.
 *
 * @example <FacetFilters.Check name="colour" value="blue" count={12} swatch="#3b6fd8">Blue</FacetFilters.Check>
 */
FacetFilters.Check = function FacetFiltersCheck(handle: Handle<FacetFilters.CheckProps>) {
	return () => {
		let { checked = false, children, count, mix, name, swatch, value, ...rest } = handle.props;
		let empty = count === 0;
		return (
			<label
				data-slot="facet-filters-check"
				{...rest}
				data-empty={empty ? "" : undefined}
				mix={mergeMix(rowStyles(), mix)}
			>
				<input
					type="checkbox"
					name={name}
					value={value}
					checked={checked}
					disabled={empty && !checked}
					mix={[raw({ inlineSize: "1rem", blockSize: "1rem" })]}
				/>
				<span mix={[raw({ display: "inline-flex", alignItems: "center", gap: "0.5rem" })]}>
					{swatch === undefined ? null : (
						<span
							aria-hidden="true"
							data-slot="facet-filters-swatch"
							style={{ background: swatch }}
							mix={[
								raw({
									flexShrink: "0",
									inlineSize: "0.875rem",
									blockSize: "0.875rem",
									borderRadius: "999px",
									boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.14)",
								}),
							]}
						/>
					)}
					{children}
				</span>
				<Count value={count} />
			</label>
		);
	};
};

/**
 * Renders an on/off filter as a switch-styled checkbox that posts `1` while on.
 *
 * @example <FacetFilters.Toggle name="in_stock" count={84} checked>In stock</FacetFilters.Toggle>
 */
FacetFilters.Toggle = function FacetFiltersToggle(handle: Handle<FacetFilters.ToggleProps>) {
	return () => {
		let { checked = false, children, count, mix, name, ...rest } = handle.props;
		return (
			<label data-slot="facet-filters-toggle" {...rest} mix={mergeMix(rowStyles(), mix)}>
				<input
					type="checkbox"
					name={name}
					value="1"
					checked={checked}
					mix={[
						raw({
							appearance: "none",
							position: "relative",
							inlineSize: "2rem",
							blockSize: "1.125rem",
							borderRadius: "999px",
							backgroundColor: "var(--ui-neutral-border-strong)",
							transition: "background-color 160ms ease",
							cursor: "inherit",
							"&::before": {
								content: '""',
								position: "absolute",
								insetBlockStart: "0.125rem",
								insetInlineStart: "0.125rem",
								inlineSize: "0.875rem",
								blockSize: "0.875rem",
								borderRadius: "999px",
								backgroundColor: "white",
								transition: "translate 160ms ease",
							},
							"&:checked": { backgroundColor: "var(--ui-neutral-fg-emphasis)" },
							"&:checked::before": { translate: "0.875rem 0" },
							"&:checked:dir(rtl)::before": { translate: "-0.875rem 0" },
						}),
						focusRing(),
						motionReduce(raw({ transition: "none", "&::before": { transition: "none" } })),
					]}
				/>
				<span>{children}</span>
				<Count value={count} />
			</label>
		);
	};
};

/**
 * A price range: two `.Bound` fields side by side, then any `.Buckets` under them.
 *
 * @example
 * <FacetFilters.Range>
 * 	<FacetFilters.Bound name="min" value={20} prefix="$">Min</FacetFilters.Bound>
 * 	<FacetFilters.Bound name="max" value={null} prefix="$">Max</FacetFilters.Bound>
 * </FacetFilters.Range>
 */
FacetFilters.Range = function FacetFiltersRange(handle: Handle<FacetFilters.RangeProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="facet-filters-range"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "1fr 1fr",
							columnGap: "0.5rem",
							rowGap: "0.625rem",
							"& > [data-facet-filters-part=buckets]": { gridColumn: "1 / -1" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One end of a range as a labelled number field. It submits on `change`, so typing a figure
 * reloads the listing once rather than per keystroke; a blank field reads as no bound.
 */
FacetFilters.Bound = function FacetFiltersBound(handle: Handle<FacetFilters.BoundProps>) {
	return () => {
		let { children, mix, name, prefix, value, ...rest } = handle.props;
		return (
			<label
				data-slot="facet-filters-bound"
				{...rest}
				mix={mergeMix([raw({ display: "grid", gap: "0.25rem", fontSize: "0.75rem" })], mix)}
			>
				<span mix={[raw({ color: "var(--ui-neutral-fg-muted)" })]}>{children}</span>
				<span
					mix={[
						raw({
							display: "flex",
							alignItems: "center",
							gap: "0.25rem",
							minBlockSize: "2.25rem",
							paddingInline: "0.625rem",
							borderRadius: "var(--ui-radius-md, 0.5rem)",
							boxShadow: "inset 0 0 0 1px var(--ui-neutral-border)",
							"&:focus-within": { boxShadow: "inset 0 0 0 2px var(--ui-brand-ring)" },
						}),
					]}
				>
					{prefix === undefined ? null : (
						<span aria-hidden="true" mix={[raw({ color: "var(--ui-neutral-fg-muted)" })]}>
							{prefix}
						</span>
					)}
					<input
						type="number"
						inputMode="numeric"
						min="0"
						name={name}
						value={value === null || value === undefined ? "" : String(value)}
						mix={[
							raw({
								inlineSize: "100%",
								minInlineSize: "0",
								border: "0",
								padding: "0",
								font: "inherit",
								fontSize: "0.875rem",
								fontVariantNumeric: "tabular-nums",
								color: "var(--ui-neutral-fg-emphasis)",
								background: "none",
								outline: "none",
							}),
						]}
					/>
				</span>
			</label>
		);
	};
};

/** Preset ranges as a list of `.Bucket` links, across the range under its fields. */
FacetFilters.Buckets = function FacetFiltersBuckets(handle: Handle<FacetFilters.BucketsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="facet-filters-buckets"
				{...rest}
				data-facet-filters-part="buckets"
				mix={mergeMix(
					[raw({ display: "grid", margin: "0", padding: "0", listStyle: "none" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * One preset range, a link to the listing with it applied and its result count, marked
 * current when `selected`.
 *
 * @example <FacetFilters.Bucket href="?max=25" count={14}>Under $25</FacetFilters.Bucket>
 */
FacetFilters.Bucket = function FacetFiltersBucket(handle: Handle<FacetFilters.BucketProps>) {
	return () => {
		let { children, count, mix, selected = false, ...rest } = handle.props;
		return (
			<li>
				<a
					data-slot="facet-filters-bucket"
					{...rest}
					aria-current={selected ? "true" : undefined}
					mix={mergeMix(
						[
							raw({
								display: "flex",
								alignItems: "center",
								justifyContent: "space-between",
								gap: "0.75rem",
								minBlockSize: "2rem",
								fontSize: "0.875rem",
								color: "var(--ui-neutral-fg)",
								textDecoration: "none",
							}),
							when("&:hover", raw({ textDecoration: "underline" })),
							when(
								"&[aria-current='true']",
								raw({ fontWeight: "650", color: "var(--ui-neutral-fg-emphasis)" }),
							),
							focusRing(),
						],
						mix,
					)}
				>
					<span>{children}</span>
					<Count value={count} />
				</a>
			</li>
		);
	};
};

/**
 * The applied filters as a wrapping row of `.Chip`s and a `.Clear` link. Render it only while
 * a filter is applied.
 *
 * @example
 * <FacetFilters.Applied aria-label="Applied filters">
 * 	<FacetFilters.Chip href="/shop">Blue</FacetFilters.Chip>
 * 	<FacetFilters.Clear href="/shop">Clear all</FacetFilters.Clear>
 * </FacetFilters.Applied>
 */
FacetFilters.Applied = function FacetFiltersApplied(handle: Handle<FacetFilters.AppliedProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="facet-filters-applied"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexWrap: "wrap",
							alignItems: "center",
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

/** One applied filter as a pill linking to the listing without it, ending in an ×. */
FacetFilters.Chip = function FacetFiltersChip(handle: Handle<FacetFilters.ChipProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<li>
				<a
					data-slot="facet-filters-chip"
					{...rest}
					mix={mergeMix(
						[
							raw({
								display: "inline-flex",
								alignItems: "center",
								gap: "0.375rem",
								minBlockSize: "2rem",
								paddingInline: "0.75rem 0.5rem",
								borderRadius: "999px",
								fontSize: "0.8125rem",
								color: "var(--ui-neutral-fg-emphasis)",
								textDecoration: "none",
								backgroundColor: "var(--ui-neutral-bg-tint)",
								boxShadow: "inset 0 0 0 1px var(--ui-neutral-border)",
							}),
							when(
								"&:hover",
								raw({ boxShadow: "inset 0 0 0 1px var(--ui-neutral-border-strong)" }),
							),
							focusRing(),
						],
						mix,
					)}
				>
					{children}
					<XIcon size={14} aria-hidden="true" />
				</a>
			</li>
		);
	};
};

/** A link to the listing with every filter removed, after the chips. */
FacetFilters.Clear = function FacetFiltersClear(handle: Handle<FacetFilters.ChipProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li>
				<a
					data-slot="facet-filters-clear"
					{...rest}
					mix={mergeMix(
						[
							raw({
								fontSize: "0.8125rem",
								fontWeight: "600",
								color: "var(--ui-neutral-fg-emphasis)",
								textUnderlineOffset: "0.2em",
							}),
						],
						mix,
					)}
				/>
			</li>
		);
	};
};

/**
 * Submits a form on every `change` inside its host's form (or, outside one, inside its
 * parent), through `requestSubmit()` so validation and submit listeners still run, and hides
 * that form's no-script controls, such as an Apply button.
 *
 * @example <span hidden mix={[autoSubmit()]} />
 */
export const autoSubmit: MixinFactory<HTMLElement> = createMixin<HTMLElement>((handle) => {
	handle.addEventListener("insert", (event) => {
		let marker = event.node;
		let scope: HTMLElement | null = marker.closest("form") ?? marker.parentElement;
		if (scope === null) return;
		for (let control of scope.querySelectorAll<HTMLElement>(`[${NO_SCRIPT_ATTRIBUTE}]`)) {
			control.hidden = true;
		}
		if (scope.hasAttribute(LIVE_ATTRIBUTE)) return;
		let live = scope;
		live.setAttribute(LIVE_ATTRIBUTE, "");
		handle.signal.addEventListener("abort", () => live.removeAttribute(LIVE_ATTRIBUTE));
		scope.addEventListener(
			"change",
			(change) => {
				let field = change.target;
				if (
					!(field instanceof HTMLInputElement) &&
					!(field instanceof HTMLSelectElement) &&
					!(field instanceof HTMLTextAreaElement)
				) {
					return;
				}
				field.form?.requestSubmit();
			},
			{ signal: handle.signal },
		);
		scope.addEventListener("formdata", (event) => dropBlankFields(event.formData), {
			signal: handle.signal,
		});
	});
});

/**
 * Leaves blank fields out of a submission, so an open-ended range writes `?price_max=25`
 * rather than `?price_min=&price_max=25`; a blank field reads as absent either way.
 */
function dropBlankFields(data: FormData) {
	let blank = new Set<string>();
	for (let [name, value] of data) if (value === "") blank.add(name);
	for (let name of blank) {
		if (data.getAll(name).every((entry) => entry === "")) data.delete(name);
	}
}

/**
 * Loads {@link autoSubmit} on a server-rendered page: rendered inside a form, or beside a
 * control that names its form, it submits that form on each change. It loads from
 * `@sdxc/ui/commerce/facet-filters`; {@link FacetFilters} and SortSelect render it.
 */
export const AutoSubmit: EntryComponent<FacetFilters.AutoSubmitProps> = clientEntry(
	"@sdxc/ui/commerce/facet-filters#AutoSubmit",
	function AutoSubmit() {
		return () => <span hidden data-slot="auto-submit" mix={[autoSubmit()]} />;
	},
);
