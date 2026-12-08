/**
 * The options a product comes in, such as colour, size and format, where every option is a
 * link to the product page with that option chosen. The server stays the source of the
 * selection, the page works without script, and a frame target swaps it in place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { mergeMix, raw } from "@sdxc/u/general";
import { when } from "@sdxc/u/state";

/** Prop types for {@link VariantPicker} and its compound parts. */
export namespace VariantPicker {
	/** Props accepted by {@link VariantPicker}; the host is a `<div>`. */
	export interface Props extends TagProps<"div"> {
		/** A frame's name every option link loads into, so choosing swaps that frame in place. */
		target?: string;
	}

	/** What the picker shares with its options. */
	export interface Context {
		target?: string;
	}

	/** Every native `<div>` attribute. */
	export interface DivProps extends TagProps<"div"> {}

	/** What an axis shares with its parts. */
	export interface AxisContext {
		/** The id `.Label` takes, which names the `.Options` group. */
		labelId: string;
	}

	/** Every native `<span>` attribute. */
	export interface SpanProps extends TagProps<"span"> {}

	/** Props accepted by {@link VariantPicker.Swatch}. */
	export interface SwatchProps {
		href: string;
		/** The colour's name; it is the link's accessible name and tooltip. */
		name: string;
		/** Any CSS colour or gradient. */
		color: string;
		selected?: boolean;
		/** Strikes the swatch through; it still links, so its page can offer a notice. */
		unavailable?: boolean;
		/** Added to the accessible name when unavailable, such as "sold out". */
		unavailableLabel?: string;
	}

	/** Props accepted by {@link VariantPicker.Choice}; the children are its words, or `.Name`, `.Detail` and `.Note`. */
	export type ChoiceProps = TagProps<"a"> & {
		href: string;
		selected?: boolean;
		/** Strikes the choice through; it still links, so its page can offer a notice. */
		unavailable?: boolean;
		/** Read after the words when unavailable, such as "sold out". */
		unavailableLabel?: string;
		/** A compact pill for sizes, or a card for formats with a detail line. @default "pill" */
		variant?: "pill" | "card";
	};
}

/**
 * Reads the target the nearest picker set; an option outside a picker loads normally.
 *
 * @param handle Runtime handle of the option performing the lookup.
 */
function readTarget(handle: Handle<unknown, any>): string | undefined {
	let context = handle.context.get(VariantPicker) as VariantPicker.Context | undefined;
	return context?.target;
}

/**
 * Renders the picker, a column of axes. Its `target` reaches every option link as
 * `data-rmx-target`, so a choice reloads that frame in place: the page keeps its scroll and
 * the address changes to the variant without a new history entry per pick.
 *
 * @example
 * <VariantPicker target="product"><VariantPicker.Axis>…<VariantPicker.Options><VariantPicker.Choice href="?size=50x70" selected>50×70</VariantPicker.Choice></VariantPicker.Options></VariantPicker.Axis></VariantPicker>
 */
export function VariantPicker(handle: Handle<VariantPicker.Props, VariantPicker.Context>) {
	return () => {
		let { children, mix, target, ...rest } = handle.props;
		handle.context.set({ target });
		return (
			<div
				{...rest}
				data-slot="variant-picker"
				mix={mergeMix([raw({ display: "grid", gap: "1.25rem" })], mix)}
			>
				{children}
			</div>
		);
	};
}

/** What an axis part reads when no axis surrounds it. */
const DEFAULT_AXIS: VariantPicker.AxisContext = { labelId: "variant-picker-label" };

/**
 * Reads the nearest axis's label id, or the default when a part renders alone.
 *
 * @param handle Runtime handle of the part performing the lookup.
 */
function readAxis(handle: Handle<unknown, any>): VariantPicker.AxisContext {
	return (
		(handle.context.get(VariantPicker.Axis) as VariantPicker.AxisContext | undefined) ??
		DEFAULT_AXIS
	);
}

/**
 * Renders one axis: a `.Header` row over its `.Options`, the group named by the header's
 * `.Label`.
 *
 * @example
 * <VariantPicker.Axis>
 * 	<VariantPicker.Header>
 * 		<VariantPicker.Label>Frame<VariantPicker.Value>Oak</VariantPicker.Value></VariantPicker.Label>
 * 		<a href="/frames">About frames</a>
 * 	</VariantPicker.Header>
 * 	<VariantPicker.Options>…</VariantPicker.Options>
 * </VariantPicker.Axis>
 */
VariantPicker.Axis = function VariantPickerAxis(
	handle: Handle<VariantPicker.DivProps, VariantPicker.AxisContext>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		handle.context.set({ labelId: `${handle.id}-label` });
		return (
			<div
				data-slot="variant-picker-axis"
				{...rest}
				mix={mergeMix([raw({ display: "grid", gap: "0.625rem" })], mix)}
			/>
		);
	};
};

/** The axis's top row: its `.Label` at the start and anything else, such as a size guide link, at the end. */
VariantPicker.Header = function VariantPickerHeader(handle: Handle<VariantPicker.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="variant-picker-header"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							alignItems: "baseline",
							justifyContent: "space-between",
							gap: "0.75rem",
							fontSize: "0.875rem",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The axis's name, such as "Colour", which names its options; a `.Value` inside follows it. */
VariantPicker.Label = function VariantPickerLabel(handle: Handle<VariantPicker.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				id={readAxis(handle).labelId}
				data-slot="variant-picker-label"
				{...rest}
				mix={mergeMix([raw({ fontWeight: "650", color: "var(--ui-neutral-fg-emphasis)" })], mix)}
			/>
		);
	};
};

/** The current choice's name after the axis's, as ": Oak" in muted type. */
VariantPicker.Value = function VariantPickerValue(handle: Handle<VariantPicker.SpanProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<span
				data-slot="variant-picker-value"
				{...rest}
				mix={mergeMix([raw({ fontWeight: "400", color: "var(--ui-neutral-fg-muted)" })], mix)}
			>
				{": "}
				{children}
			</span>
		);
	};
};

/** The axis's swatches or choices as a wrapping group named by its `.Label`. */
VariantPicker.Options = function VariantPickerOptions(handle: Handle<VariantPicker.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				role="group"
				aria-labelledby={readAxis(handle).labelId}
				data-slot="variant-picker-options"
				{...rest}
				mix={mergeMix([raw({ display: "flex", flexWrap: "wrap", gap: "0.5rem" })], mix)}
			/>
		);
	};
};

/**
 * Renders a round colour swatch as a link, ringed when selected and struck diagonally when
 * unavailable. The name is its accessible name and its tooltip.
 *
 * @example <VariantPicker.Swatch href="?frame=oak" name="Oak" color="#b58a5a" selected />
 */
VariantPicker.Swatch = function VariantPickerSwatch(handle: Handle<VariantPicker.SwatchProps>) {
	return () => {
		let {
			color,
			href,
			name,
			selected = false,
			unavailable = false,
			unavailableLabel,
		} = handle.props;
		let target = readTarget(handle);
		let accessibleName =
			unavailable && unavailableLabel !== undefined ? `${name}, ${unavailableLabel}` : name;
		return (
			<a
				href={href}
				title={name}
				aria-label={accessibleName}
				aria-current={selected ? "true" : undefined}
				data-rmx-target={target}
				data-rmx-reset-scroll={target === undefined ? undefined : "false"}
				data-rmx-history={target === undefined ? undefined : "replace"}
				data-unavailable={unavailable ? "" : undefined}
				data-slot="variant-picker-swatch"
				mix={[
					raw({
						position: "relative",
						display: "inline-block",
						inlineSize: "2.25rem",
						blockSize: "2.25rem",
						borderRadius: "999px",
						boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.14)",
						cursor: "pointer",
					}),
					when(
						"&[aria-current='true']",
						raw({
							outline: "2px solid var(--ui-neutral-fg-emphasis)",
							outlineOffset: "2px",
						}),
					),
					when(
						"&:hover:not([aria-current='true'])",
						raw({ outline: "1px solid var(--ui-neutral-border-strong)", outlineOffset: "2px" }),
					),
					when(
						"&:focus-visible",
						raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "3px" }),
					),
					when(
						"&[data-unavailable]::after",
						raw({
							content: '""',
							position: "absolute",
							inset: "0",
							borderRadius: "inherit",
							background:
								"linear-gradient(to top right, transparent calc(50% - 1px), var(--ui-bg, white) calc(50% - 1px), var(--ui-bg, white) calc(50% + 1px), transparent calc(50% + 1px))",
							opacity: "0.9",
						}),
					),
				]}
				style={{ background: color }}
			/>
		);
	};
};

/**
 * Renders a choice as a link: a pill for a size, or a card stacking a `.Name`, `.Detail` and
 * `.Note`. A card stands at least 44px tall, so it is an easy target on a phone. An
 * unavailable choice strikes its `.Name`, or its whole text when it has none.
 *
 * @example <VariantPicker.Choice href="?size=a2">A2</VariantPicker.Choice>
 * @example
 * <VariantPicker.Choice variant="card" href="?format=digital">
 * 	<VariantPicker.Name>Digital</VariantPicker.Name>
 * 	<VariantPicker.Detail>Instant download</VariantPicker.Detail>
 * </VariantPicker.Choice>
 */
VariantPicker.Choice = function VariantPickerChoice(handle: Handle<VariantPicker.ChoiceProps>) {
	return () => {
		let {
			children,
			mix,
			selected = false,
			unavailable = false,
			unavailableLabel,
			variant = "pill",
			...rest
		} = handle.props;
		let target = readTarget(handle);
		let card = variant === "card";
		return (
			<a
				data-slot="variant-picker-choice"
				{...rest}
				aria-current={selected ? "true" : undefined}
				data-rmx-target={target}
				data-rmx-reset-scroll={target === undefined ? undefined : "false"}
				data-rmx-history={target === undefined ? undefined : "replace"}
				data-unavailable={unavailable ? "" : undefined}
				data-variant={variant}
				mix={mergeMix(
					[
						raw({
							display: card ? "grid" : "inline-flex",
							alignItems: "center",
							alignContent: "center",
							justifyContent: card ? "start" : "center",
							gap: "0.125rem",
							boxSizing: "border-box",
							minInlineSize: card ? "9rem" : "3rem",
							minBlockSize: card ? "2.75rem" : "2.5rem",
							flex: card ? "1 1 9rem" : "0 0 auto",
							paddingInline: card ? "0.875rem" : "1rem",
							paddingBlock: card ? "0.625rem" : "0",
							borderRadius: card ? "var(--ui-radius-md, 0.5rem)" : "999px",
							fontSize: "0.875rem",
							fontWeight: "500",
							color: "var(--ui-neutral-fg-emphasis)",
							textDecoration: "none",
							boxShadow: "inset 0 0 0 1px var(--ui-neutral-border)",
							"&:hover": { boxShadow: "inset 0 0 0 1px var(--ui-neutral-border-strong)" },
							"&[data-unavailable]": { color: "var(--ui-neutral-fg-muted)" },
							"&[aria-current='true']": {
								boxShadow: "inset 0 0 0 2px var(--ui-neutral-fg-emphasis)",
								backgroundColor: "var(--ui-neutral-bg-tint)",
							},
						}),
						when(
							"&:focus-visible",
							raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" }),
						),
						when(
							"&[data-unavailable]:not(:has(> [data-variant-picker-part='name']))",
							raw({ textDecoration: "line-through" }),
						),
						when(
							"&[data-unavailable] > [data-variant-picker-part='name']",
							raw({ textDecoration: "line-through" }),
						),
					],
					mix,
				)}
			>
				{children}
				{unavailable && unavailableLabel !== undefined ? (
					<span mix={[visuallyHidden()]}>{`, ${unavailableLabel}`}</span>
				) : null}
			</a>
		);
	};
};

/** A card choice's name in bold, struck through while the choice is unavailable. */
VariantPicker.Name = function VariantPickerName(handle: Handle<VariantPicker.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="variant-picker-name"
				{...rest}
				data-variant-picker-part="name"
				mix={mergeMix([raw({ fontWeight: "650" })], mix)}
			/>
		);
	};
};

/** A card's second line, such as its price or "Instant download". */
VariantPicker.Detail = function VariantPickerDetail(handle: Handle<VariantPicker.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="variant-picker-choice-detail"
				{...rest}
				mix={mergeMix(
					[
						raw({
							fontSize: "0.8125rem",
							fontVariantNumeric: "tabular-nums",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** A small line under a card's detail, such as "Only 2 left". */
VariantPicker.Note = function VariantPickerNote(handle: Handle<VariantPicker.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="variant-picker-choice-note"
				{...rest}
				mix={mergeMix([raw({ fontSize: "0.75rem", color: "var(--ui-neutral-fg-muted)" })], mix)}
			/>
		);
	};
};
