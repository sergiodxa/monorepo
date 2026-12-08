/**
 * A gauge drawn as a row of equal segments, filled from the start up to the value, like a
 * game's save slot or a stereo's level lights. A square-root scale keeps a small value
 * visible beside a large maximum, so a nine-hour game still shows against a four-hundred-hour one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";
import { when } from "@sdxc/u/state";

import { warnIfNoAccessibleLabel } from "../utils/warn-if-no-accessible-name.js";

/** Segment count {@link SegmentedMeter} draws when `segments` is omitted. */
const DEFAULT_SEGMENTS = 10;

/** Upper bound {@link SegmentedMeter} measures against when `max` is omitted. */
const DEFAULT_MAX = 100;

/** Lower bound {@link SegmentedMeter} measures from when `min` is omitted. */
const DEFAULT_MIN = 0;

/** How {@link SegmentedMeter} maps a value to segments when `scale` is omitted. */
const DEFAULT_SCALE: SegmentedMeter.Scale = "linear";

/** Fill colour {@link SegmentedMeter} uses when `color` is omitted. */
const DEFAULT_COLOR: SegmentedMeter.Color = "brand";

/**
 * Prop types for {@link SegmentedMeter}.
 */
export namespace SegmentedMeter {
	/**
	 * `linear` fills segments in proportion to the value; `sqrt` fills them in proportion to
	 * the square root of the value's share, which lifts small values off the floor.
	 */
	export type Scale = "linear" | "sqrt";

	/** The semantic colour of the filled segments; `--ui-segmented-meter-fill` overrides it. */
	export type Color = "brand" | "neutral" | "success" | "warning" | "danger";

	/**
	 * The custom properties the meter reads, set on it through `mix` or `style`. Each one falls
	 * back to the default look, so a caller sets only what it changes.
	 */
	export interface CustomProperties {
		/** A filled segment's colour; the `color`'s solid by default. */
		"--ui-segmented-meter-fill"?: string;
		/** An empty segment's colour. */
		"--ui-segmented-meter-track"?: string;
		/** The outline drawn inside a filled segment; `transparent` by default. */
		"--ui-segmented-meter-fill-outline"?: string;
		/** The meter's height. */
		"--ui-segmented-meter-block-size"?: string;
		/** The space between segments. */
		"--ui-segmented-meter-gap"?: string;
		/** Each segment's corner radius. */
		"--ui-segmented-meter-radius"?: string;
	}

	/**
	 * Every native `<div>` attribute, plus the value it shows and how. `aria-label` or
	 * `aria-labelledby` names what it measures, and `aria-valuetext` says the value in words.
	 */
	export interface Props extends TagProps<"div"> {
		value: number;
		/** @default 0 */
		min?: number;
		/** @default 100 */
		max?: number;
		/** @default 10 */
		segments?: number;
		/** @default "linear" */
		scale?: Scale;
		/** @default "brand" */
		color?: Color;
	}
}

/**
 * The number of segments a value fills: none for a value at or under `min`, at least one for
 * any value above it, and every segment for a value at or over `max`.
 *
 * @returns A whole number from 0 to `segments`.
 */
function filledSegments(
	value: number,
	{
		min = DEFAULT_MIN,
		max = DEFAULT_MAX,
		segments = DEFAULT_SEGMENTS,
		scale = DEFAULT_SCALE,
	}: Pick<SegmentedMeter.Props, "min" | "max" | "segments" | "scale"> = {},
): number {
	if (!(value > min) || !(max > min)) return 0;
	let share = Math.min(1, (value - min) / (max - min));
	let scaled = scale === "sqrt" ? Math.sqrt(share) : share;
	return Math.min(segments, Math.max(1, Math.round(scaled * segments)));
}

/**
 * Renders the meter as an ARIA `meter` whose segments are drawn and hidden from assistive
 * technology, so a screen reader hears the value and its range once. Dev mode warns when it
 * has no accessible name.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the meter.
 * @example <SegmentedMeter value={9} max={420} segments={20} scale="sqrt" aria-label="Playtime" aria-valuetext="9 hours" />
 * @example <SegmentedMeter value={3} max={5} segments={5} color="success" aria-label="Difficulty" />
 */
export function SegmentedMeter(handle: Handle<SegmentedMeter.Props>) {
	return () => {
		let { color, max, min, mix, scale, segments, value, ...rest } = handle.props;
		let resolvedMin = min ?? DEFAULT_MIN;
		let resolvedMax = max ?? DEFAULT_MAX;
		let count = Math.max(1, Math.floor(segments ?? DEFAULT_SEGMENTS));
		let filled = filledSegments(value, {
			min: resolvedMin,
			max: resolvedMax,
			segments: count,
			scale: scale ?? DEFAULT_SCALE,
		});
		let resolvedColor = color ?? DEFAULT_COLOR;

		warnIfNoAccessibleLabel(
			handle.props,
			"SegmentedMeter: needs an `aria-label` or `aria-labelledby` naming what it measures, since its segments are hidden from assistive technology.",
		);

		return (
			<div
				role="meter"
				aria-valuemin={resolvedMin}
				aria-valuemax={resolvedMax}
				aria-valuenow={Math.min(resolvedMax, Math.max(resolvedMin, value))}
				data-slot="segmented-meter"
				{...rest}
				data-color={resolvedColor}
				data-filled={String(filled)}
				mix={mergeMix(
					[
						raw({
							"--ui-segmented-meter-tone": `var(--ui-${resolvedColor}-bg-solid)`,
							display: "grid",
							gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
							gap: "var(--ui-segmented-meter-gap, 2px)",
							blockSize: "var(--ui-segmented-meter-block-size, 0.75rem)",
							minInlineSize: "0",
						}),
					],
					mix,
				)}
			>
				{Array.from({ length: count }, (_, index) => (
					<span
						aria-hidden="true"
						data-slot="segmented-meter-segment"
						data-filled={index < filled ? "" : undefined}
						mix={[
							raw({
								borderRadius: "var(--ui-segmented-meter-radius, 1px)",
								backgroundColor: "var(--ui-segmented-meter-track, var(--ui-neutral-border))",
							}),
							when(
								"&[data-filled]",
								raw({
									backgroundColor: "var(--ui-segmented-meter-fill, var(--ui-segmented-meter-tone))",
									outline: "1px solid var(--ui-segmented-meter-fill-outline, transparent)",
									outlineOffset: "-1px",
								}),
							),
						]}
					/>
				))}
			</div>
		);
	};
}
