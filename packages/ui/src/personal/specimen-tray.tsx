/**
 * A collector's tray of compartments on felt, each holding one object drawn at its real size
 * against the tray's scale, so a long key looks long beside a short one. `Ruler` lays a
 * measuring rule under a drawing at the same scale.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw, vars } from "@sdxc/u/general";
import { container } from "@sdxc/u/layout";

/** The container compartments and specimens measure the tray's width against. */
const CONTAINER_NAME = "ui-specimen-tray";

/** One compartment's width, which stands for the tray's `scale`. */
const CELL = "var(--ui-specimen-tray-cell, 15rem)";

/** A compartment's inline padding, which the drawable width of one cell leaves out. */
const INSET = "1rem";

/**
 * Tray width from which a compartment spans two cells: two default cells and their gap. A
 * tray narrower than that is one column, where every compartment takes one cell.
 */
const TWO_CELLS = "31rem";

/**
 * Prop types for {@link SpecimenTray}, its compartments and {@link Ruler}.
 */
export namespace SpecimenTray {
	/** What the tray shares with its compartments. */
	export interface Context {
		scale: number;
	}

	/**
	 * The custom properties the tray reads, set on it through `mix` or `style`; each falls back
	 * to the default look.
	 */
	export interface CustomProperties {
		/** One compartment's width, which `scale` is drawn against; a phone narrows it to fit. */
		"--ui-specimen-tray-cell"?: string;
		/** The space between compartments. */
		"--ui-specimen-tray-gap"?: string;
		/** The felt the compartments sit in. */
		"--ui-specimen-tray-bg"?: string;
		/** The wooden frame drawn inside the tray's edge. */
		"--ui-specimen-tray-frame"?: string;
		/** A compartment's well, darker than the felt. */
		"--ui-specimen-tray-compartment-bg"?: string;
		/** A compartment's well under the pointer. */
		"--ui-specimen-tray-compartment-hover-bg"?: string;
		/** The text colour inside the tray. */
		"--ui-specimen-tray-fg"?: string;
		/** The shadow a specimen casts on the felt. */
		"--ui-specimen-tray-shadow"?: string;
	}

	/** Every native `<ul>` attribute, plus the length one compartment stands for. */
	export interface Props extends TagProps<"ul"> {
		/**
		 * The real length one compartment's width stands for, in the unit the compartments'
		 * `size` is written in, such as 130 for a tray of keys measured in millimetres.
		 */
		scale: number;
	}

	/** Every native `<li>` attribute, plus the real length of what it holds. */
	export interface CompartmentProps extends TagProps<"li"> {
		/** The object's real length, in the tray's unit; one longer than `scale` takes two cells. */
		size: number;
	}

	/** Every native `<div>` attribute; holds the drawing or photograph of the object. */
	export interface SpecimenProps extends TagProps<"div"> {}
}

/**
 * Renders the tray as a `<ul>` of fixed-width cells on felt inside a wooden frame, centred in
 * its width and a size container, sharing `scale` with every {@link SpecimenTray.Compartment}.
 *
 * @param handle Runtime handle carrying the host `<ul>`'s props.
 * @returns The render function producing the tray.
 * @example
 * <SpecimenTray scale={130} aria-label="Orphan keys">
 * 	<SpecimenTray.Compartment size={64}>
 * 		<a href="/keys/ferry-locker">
 * 			<SpecimenTray.Specimen><KeyDrawing /></SpecimenTray.Specimen>
 * 			<span>The ferry locker key · 64 mm</span>
 * 		</a>
 * 	</SpecimenTray.Compartment>
 * </SpecimenTray>
 */
export function SpecimenTray(handle: Handle<SpecimenTray.Props, SpecimenTray.Context>) {
	return () => {
		let { mix, scale, ...rest } = handle.props;
		handle.context.set({ scale });
		return (
			<ul
				data-slot="specimen-tray"
				{...rest}
				mix={mergeMix(
					[
						container(CONTAINER_NAME),
						raw({ boxSizing: "border-box", inlineSize: "100%" }),
						raw({
							listStyle: "none",
							margin: 0,
							padding: "clamp(0.75rem, 2.5cqi, 1.25rem)",
							display: "grid",
							gridTemplateColumns: `repeat(auto-fill, min(${CELL}, 100%))`,
							gridAutoFlow: "dense",
							justifyContent: "center",
							gap: "var(--ui-specimen-tray-gap, 1rem)",
							color: "var(--ui-specimen-tray-fg, var(--ui-color-neutral-50, oklch(0.97 0.0 0)))",
							backgroundColor:
								"var(--ui-specimen-tray-bg, color-mix(in oklch, var(--ui-color-success-900, oklch(0.28 0.09 150)) 70%, var(--ui-color-neutral-900, oklch(0.28 0 0))))",
							backgroundImage:
								"radial-gradient(color-mix(in oklch, var(--ui-color-neutral-50, oklch(0.97 0.0 0)) 6%, transparent) 1px, transparent 1.5px)",
							backgroundSize: "5px 5px",
							borderRadius: "var(--ui-radius-sm, 0.25rem)",
							boxShadow:
								"inset 0 0 0 10px var(--ui-specimen-tray-frame, var(--ui-color-warning-800, oklch(0.38 0.12 80))), inset 0 0 0 12px color-mix(in oklch, var(--ui-specimen-tray-frame, var(--ui-color-warning-800, oklch(0.38 0.12 80))) 60%, black)",
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * One compartment as an `<li>`: a sunken well holding a {@link SpecimenTray.Specimen} and its
 * label. One whose `size` is over the tray's `scale` spans two cells once two fit, so the
 * object keeps its scale; a link inside lights the well under the pointer and rings it on focus.
 *
 * @param handle Runtime handle carrying the host `<li>`'s props.
 * @returns The render function producing the compartment.
 * @example <SpecimenTray.Compartment size={92}>…</SpecimenTray.Compartment>
 */
SpecimenTray.Compartment = function SpecimenTrayCompartment(
	handle: Handle<SpecimenTray.CompartmentProps>,
) {
	return () => {
		let { mix, size, ...rest } = handle.props;
		let tray = handle.context.get(SpecimenTray) as SpecimenTray.Context | undefined;
		let scale = tray?.scale ?? size;
		let span = size > scale ? 2 : 1;
		return (
			<li
				data-slot="specimen-tray-compartment"
				{...rest}
				data-span={span}
				mix={mergeMix(
					[
						vars({ "ui-specimen-tray-ratio": scale > 0 ? size / scale : 1 }),
						raw({
							display: "flex",
							flexDirection: "column",
							justifyContent: "space-between",
							gap: "1rem",
							minInlineSize: 0,
							padding: `1.5rem ${INSET} 1rem`,
							backgroundColor:
								"var(--ui-specimen-tray-compartment-bg, color-mix(in oklch, black 18%, transparent))",
							boxShadow: "inset 0 2px 6px color-mix(in oklch, black 45%, transparent)",
							"&:has(a:hover)": {
								backgroundColor:
									"var(--ui-specimen-tray-compartment-hover-bg, color-mix(in oklch, var(--ui-color-neutral-50, oklch(0.97 0.0 0)) 6%, transparent))",
							},
							"&:has(a:focus-visible)": {
								outline: "3px solid var(--ui-brand-ring)",
								outlineOffset: "-3px",
							},
							"& a": { color: "inherit", textDecoration: "none", outline: "none" },
							[`@container ${CONTAINER_NAME} (min-width: ${TWO_CELLS})`]: {
								"&[data-span='2']": { gridColumn: "span 2" },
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
 * The object itself, sized to its share of the tray's scale: as wide as its `size` is of one
 * cell's drawable width, capped at the compartment, so a drawing set to fill its box (`width="100%"`) shows its
 * true length. It casts a shadow on the felt.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the specimen.
 * @example <SpecimenTray.Specimen><svg viewBox="0 0 128 40" width="100%">…</svg></SpecimenTray.Specimen>
 */
SpecimenTray.Specimen = function SpecimenTraySpecimen(handle: Handle<SpecimenTray.SpecimenProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="specimen-tray-specimen"
				{...rest}
				mix={mergeMix(
					[
						raw({
							inlineSize: `min(100%, (min(${CELL}, 100cqi) - 2 * ${INSET}) * var(--ui-specimen-tray-ratio, 1))`,
							filter:
								"drop-shadow(var(--ui-specimen-tray-shadow, 0 6px 4px color-mix(in oklch, black 45%, transparent)))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Prop types for {@link Ruler}.
 */
export namespace Ruler {
	/**
	 * The custom properties the rule reads, set on it or on any ancestor; each falls back to the
	 * default look.
	 */
	export interface CustomProperties {
		/** The colour of the edge and ticks. */
		"--ui-ruler-fg"?: string;
		/** The colour of the numbers. */
		"--ui-ruler-label-fg"?: string;
		/** The numbers' typeface. */
		"--ui-ruler-font-family"?: string;
		/** The height of the longest tick. */
		"--ui-ruler-tick-height"?: string;
	}

	/** Every native `<div>` attribute, plus the divisions the rule is marked in. */
	export interface Props extends TagProps<"div"> {
		/** How many of the smallest divisions the rule runs to, such as 64 for 64 mm. */
		length: number;
		/** Divisions between two numbered ticks. @default 10 */
		major?: number;
		/** Divisions between two middling ticks; `0` draws none. @default 5 */
		mid?: number;
		/** The value one division adds to the numbers, such as 0.1 to number centimetres. @default 1 */
		step?: number;
	}
}

/**
 * A measuring rule as wide as its container: an edge with a tick at every division, longer
 * ones at each `mid` and `major`, and a number under each `major`. Set inside a box as wide
 * as the drawing it measures, it reads at the drawing's scale. It is hidden from assistive
 * technology unless it carries an `aria-label`, which makes it an image.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the rule.
 * @example <Ruler length={64} />
 * @example <Ruler length={64} step={0.1} aria-label="6.4 centimetres" />
 */
export function Ruler(handle: Handle<Ruler.Props>) {
	return () => {
		let { length, major = 10, mid = 5, mix, step = 1, ...rest } = handle.props;
		let divisions = Math.max(length, 1);
		let numbered = Math.floor(divisions / Math.max(major, 1));
		let labelled = rest["aria-label"] !== undefined;
		let ink = "var(--ui-ruler-fg, var(--ui-neutral-fg-emphasis))";
		let ticks = (every: number, height: string) =>
			`repeating-linear-gradient(to right, ${ink} 0 1px, transparent 1px calc(100% * ${every} / ${divisions})) 0 0 / 100% ${height} no-repeat`;
		return (
			<div
				data-slot="ruler"
				role={labelled ? "img" : undefined}
				aria-hidden={labelled ? undefined : "true"}
				{...rest}
				mix={mergeMix(
					[
						raw({
							position: "relative",
							direction: "ltr",
							paddingBlockStart: "calc(var(--ui-ruler-tick-height, 0.6rem) + 0.15rem)",
							blockSize: "calc(var(--ui-ruler-tick-height, 0.6rem) + 1.1rem)",
							fontFamily:
								"var(--ui-ruler-font-family, var(--ui-font-mono, ui-monospace, monospace))",
							fontSize: "0.625rem",
							fontVariantNumeric: "tabular-nums",
							lineHeight: 1,
							color: "var(--ui-ruler-label-fg, var(--ui-neutral-fg-muted))",
							"&::before": {
								content: '""',
								position: "absolute",
								insetBlockStart: 0,
								insetInline: 0,
								blockSize: "var(--ui-ruler-tick-height, 0.6rem)",
								borderBlockStart: `1px solid ${ink}`,
								borderInlineEnd: `1px solid ${ink}`,
								background: [
									ticks(Math.max(major, 1), "100%"),
									...(mid > 0 ? [ticks(mid, "66%")] : []),
									ticks(1, "40%"),
								].join(", "),
							},
						}),
					],
					mix,
				)}
			>
				{Array.from({ length: numbered + 1 }, (_, index) => (
					<span
						data-slot="ruler-number"
						style={`inset-inline-start: ${(index * major * 100) / divisions}%`}
						mix={[
							raw({
								position: "absolute",
								inlineSize: "3em",
								marginInlineStart: "-1.5em",
								textAlign: "center",
							}),
						]}
					>
						{String(Number((index * major * step).toFixed(6)))}
					</span>
				))}
			</div>
		);
	};
}
