/**
 * An asymmetric wall of pieces, each placed by its own span, dropped below its row and tilted,
 * so one grid hangs a scrapbook of pinned and taped objects or a salon of prints. `Pinned`
 * tilts any piece off the wall, and `Tape` holds one up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw, vars } from "@sdxc/u/general";
import { container } from "@sdxc/u/layout";
import { motionSafe } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

/** The container every piece places itself against. */
const CONTAINER_NAME = "ui-wall";

/** Wall width from which pieces take their `mid` span, rows and full tilt. */
const MID_WIDTH = "36rem";

/** Wall width from which pieces take their `wide` span and their drop. */
const WIDE_WIDTH = "60rem";

/** A piece's columns of twelve on a wide wall, which hangs three pieces across. */
const DEFAULT_SPAN = 4;

/** How long a tilted piece takes to straighten under the pointer. */
const STRAIGHTEN = "260ms cubic-bezier(0.3, 0.7, 0.4, 1)";

/** Where a leaning piece goes under the pointer or focus: upright and lifted a little. */
const STRAIGHT = { rotate: "0deg", translate: "0 -3px" };

/**
 * Prop types for {@link Wall}, its piece and the {@link Pinned} and {@link Tape} pieces.
 */
export namespace Wall {
	/**
	 * The custom properties the wall reads, set on it through `mix` or `style`; each falls back
	 * to the default look.
	 */
	export interface CustomProperties {
		/** The space between rows of pieces. */
		"--ui-wall-row-gap"?: string;
		/** The space between columns; capped at 3% of the wall so twelve tracks fit a phone. */
		"--ui-wall-column-gap"?: string;
		/** A piece's width on a one-column wall; below 100%, pieces alternate sides. */
		"--ui-wall-narrow-width"?: string;
	}

	/** A piece's columns at the two wall widths that set pieces side by side. */
	export interface Span {
		/** Columns of twelve from a 60rem-wide wall. */
		wide: number;
		/** Columns of six from a 36rem-wide wall; three quarters of `wide` when left out. */
		mid?: number;
	}

	/** Every native `<ul>` attribute, plus how pieces pack. */
	export interface Props extends TagProps<"ul"> {
		/** Fills gaps a wide or tall piece leaves with later pieces, as a salon hang does. */
		dense?: boolean;
	}

	/** Every native `<li>` attribute, plus where the piece hangs. */
	export interface PieceProps extends TagProps<"li"> {
		/** Columns of twelve, or a {@link Wall.Span} per width; a phone gives every piece the row. */
		span?: number | Span;
		/** Rows the piece runs down from a 36rem wall, for a tall print. */
		rows?: number;
		/** Degrees the piece leans; halved on a one-column wall, straight under the pointer. */
		tilt?: number;
		/** Space above the piece on a wide wall, which staggers the row, such as `2rem`. */
		drop?: string;
	}
}

/**
 * Renders the wall as a `<ul>` on twelve columns and a size container, so each
 * {@link Wall.Piece} places itself by the wall's own width: one column on a phone, its `mid`
 * span from 36rem and its `wide` span from 60rem.
 *
 * @param handle Runtime handle carrying the host `<ul>`'s props.
 * @returns The render function producing the wall.
 * @example
 * <Wall aria-label="On the wall this month">
 * 	<Wall.Piece span={{ wide: 4, mid: 3 }} tilt={-2.5} drop="1rem">
 * 		<Tape at="top" />
 * 		<a href="/photographs/harbour">…</a>
 * 	</Wall.Piece>
 * </Wall>
 * @example
 * <Wall dense>
 * 	<Wall.Piece span={8}>{widePrint}</Wall.Piece>
 * 	<Wall.Piece rows={2}>{tallPrint}</Wall.Piece>
 * </Wall>
 */
export function Wall(handle: Handle<Wall.Props>) {
	return () => {
		let { dense = false, mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="wall"
				{...rest}
				data-dense={dense ? "" : undefined}
				mix={mergeMix(
					[
						container(CONTAINER_NAME),
						raw({ boxSizing: "border-box", inlineSize: "100%" }),
						raw({
							listStyle: "none",
							margin: 0,
							padding: 0,
							display: "grid",
							gridTemplateColumns: "repeat(12, minmax(0, 1fr))",
							alignItems: "start",
							rowGap: "var(--ui-wall-row-gap, 2.5rem)",
							columnGap: "min(var(--ui-wall-column-gap, 2rem), 3%)",
						}),
						when("&[data-dense]", raw({ gridAutoFlow: "dense" })),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * One piece on the wall as an `<li>`: the whole row on a phone, alternating sides when
 * `--ui-wall-narrow-width` is under 100%, then its span, rows, drop and tilt as the wall
 * widens. It straightens and lifts under the pointer or focus, and holds a {@link Tape}.
 *
 * @param handle Runtime handle carrying the host `<li>`'s props.
 * @returns The render function producing the piece.
 * @example <Wall.Piece span={{ wide: 5, mid: 3 }} tilt={1.5}>…</Wall.Piece>
 */
Wall.Piece = function WallPiece(handle: Handle<Wall.PieceProps>) {
	return () => {
		let { drop = "0px", mix, rows = 1, span = DEFAULT_SPAN, tilt = 0, ...rest } = handle.props;
		let wide = typeof span === "number" ? span : span.wide;
		let mid =
			typeof span === "number" || span.mid === undefined
				? Math.round(wide * 0.75)
				: Math.min(span.mid, 6);
		return (
			<li
				data-slot="wall-piece"
				{...rest}
				mix={mergeMix(
					[
						vars({
							"ui-wall-piece-wide": Math.min(Math.max(wide, 1), 12),
							"ui-wall-piece-mid": Math.min(Math.max(mid, 1), 6) * 2,
							"ui-wall-piece-rows": Math.max(rows, 1),
							"ui-wall-piece-tilt": `${tilt}deg`,
							"ui-wall-piece-drop": drop,
						}),
						raw({
							gridColumn: "1 / -1",
							inlineSize: "var(--ui-wall-narrow-width, 100%)",
							"&:nth-child(even)": { justifySelf: "end" },
							...leaning("calc(var(--ui-wall-piece-tilt) / 2)"),
							[`@container ${CONTAINER_NAME} (min-width: ${MID_WIDTH})`]: {
								inlineSize: "auto",
								justifySelf: "stretch",
								gridColumn: "span var(--ui-wall-piece-mid)",
								gridRow: "span var(--ui-wall-piece-rows)",
								rotate: "var(--ui-wall-piece-tilt)",
								"&:nth-child(even)": { justifySelf: "stretch" },
							},
							[`@container ${CONTAINER_NAME} (min-width: ${WIDE_WIDTH})`]: {
								gridColumn: "span var(--ui-wall-piece-wide)",
								marginBlockStart: "var(--ui-wall-piece-drop)",
							},
							"&:is(:hover, :focus-within)": STRAIGHT,
						}),
						motionSafe(raw({ transition: `rotate ${STRAIGHTEN}, translate ${STRAIGHTEN}` })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The resting lean every pinned piece shares, positioned for its tape. A piece writes it with
 * its other rules in one `raw()`, beside {@link STRAIGHT} under `:hover`, so the straightening
 * rule always outranks the lean.
 *
 * @param angle The rotation as a CSS angle, usually a custom property.
 */
function leaning(angle: string) {
	return { position: "relative", rotate: angle } as const;
}

/**
 * Prop types for {@link Pinned}.
 */
export namespace Pinned {
	/** Every native `<div>` attribute, plus how far the piece leans. */
	export interface Props extends TagProps<"div"> {
		/** Degrees the piece leans; it straightens under the pointer or focus. */
		tilt?: number;
	}
}

/**
 * A piece pinned up anywhere off a {@link Wall}: a caption card, a note, a label in a list.
 * It leans by `tilt`, holds a {@link Tape}, and straightens and lifts under the pointer or
 * focus, with the motion eased only where reduced motion is off.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the piece.
 * @example
 * <Pinned tilt={-1}>
 * 	<Tape at="start" />
 * 	<a href="/keys/ferry-locker">The ferry locker key</a>
 * </Pinned>
 */
export function Pinned(handle: Handle<Pinned.Props>) {
	return () => {
		let { mix, tilt = 0, ...rest } = handle.props;
		return (
			<div
				data-slot="pinned"
				{...rest}
				mix={mergeMix(
					[
						vars({ "ui-pinned-tilt": `${tilt}deg` }),
						raw({ ...leaning("var(--ui-pinned-tilt)"), "&:is(:hover, :focus-within)": STRAIGHT }),
						motionSafe(raw({ transition: `rotate ${STRAIGHTEN}, translate ${STRAIGHTEN}` })),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * Prop types for {@link Tape}.
 */
export namespace Tape {
	/** Where the strip holds the piece: across the top edge, or over either top corner. */
	export type Placement = "top" | "start" | "end";

	/**
	 * The custom properties the strip reads, set on it or on any ancestor; each falls back to
	 * the default look.
	 */
	export interface CustomProperties {
		/** The tape's colour, translucent so the piece shows through. */
		"--ui-tape-bg"?: string;
		/** The strip's length. */
		"--ui-tape-length"?: string;
		/** The strip's width. */
		"--ui-tape-width"?: string;
	}

	/** Every native `<span>` attribute, plus where the strip sits. */
	export interface Props extends TagProps<"span"> {
		/** @default "top" */
		at?: Placement;
	}
}

/**
 * A strip of translucent tape with torn ends, laid over the top edge or a top corner of
 * the {@link Wall.Piece} or {@link Pinned} it sits in. It is decoration, hidden from
 * assistive technology, and lets the pointer through to the piece.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the strip.
 * @example <Tape at="end" />
 */
export function Tape(handle: Handle<Tape.Props>) {
	return () => {
		let { at = "top", mix, ...rest } = handle.props;
		return (
			<span
				data-slot="tape"
				aria-hidden="true"
				{...rest}
				data-at={at}
				mix={mergeMix(
					[
						raw({
							position: "absolute",
							zIndex: 2,
							insetBlockStart: "calc(var(--ui-tape-width, 1.4rem) * -0.5)",
							inlineSize: "var(--ui-tape-length, 5.5rem)",
							blockSize: "var(--ui-tape-width, 1.4rem)",
							backgroundColor:
								"var(--ui-tape-bg, color-mix(in oklch, var(--ui-color-warning-100, oklch(0.94 0.042 80)) 72%, transparent))",
							backgroundImage:
								"repeating-linear-gradient(90deg, transparent 0 3px, color-mix(in oklch, var(--ui-color-neutral-50, oklch(0.97 0.0 0)) 14%, transparent) 3px 4px)",
							clipPath:
								"polygon(2% 8%, 0 30%, 3% 52%, 0 76%, 2% 100%, 98% 94%, 100% 70%, 97% 46%, 100% 22%, 98% 0)",
							pointerEvents: "none",
						}),
						when(
							"&[data-at='top']",
							raw({ insetInlineStart: "50%", translate: "-50% 0", rotate: "-3deg" }),
						),
						when("&[data-at='start']", raw({ insetInlineStart: "-1rem", rotate: "-38deg" })),
						when("&[data-at='end']", raw({ insetInlineEnd: "-1rem", rotate: "36deg" })),
					],
					mix,
				)}
			/>
		);
	};
}
