/**
 * The shadows and lights of a color, worked out in OKLCH so each step looks as far from the next.
 * Shadows lean to blue and lights to yellow, as they do under the sun, which keeps small drawings
 * from looking washed out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Color } from "@sdxc/color";

import { hexOf, rgbaOf } from "./palette.js";

/** The hues that shadows and lights lean to, in degrees. */
const COLD = 285;
const WARM = 100;

/** The chroma a gray takes at each end, so it leans to those hues too. */
const TINGE = 0.02;

/** The degrees from one hue to another by the shorter way around. */
function turnTo(from: number, to: number): number {
	return ((to - from + 540) % 360) - 180;
}

/**
 * Several tones of one material from its base color, darkest first. The base is the middle one,
 * unchanged; with an even number, it is the first of the lighter half. Throws a `RangeError` for
 * text that is no color and for fewer than two steps.
 *
 * @param options.shift - The most degrees a hue moves, 0 for the same hue in every tone
 * @returns Hex colors, as many as `steps`, 5 unless told otherwise
 * @example let [outline, shadow, base, light, shine] = ramp("#3c5cc0");
 */
export function ramp<const Steps extends number = 5>(
	color: string,
	steps: Steps = 5 as Steps,
	{ shift = 40 }: { shift?: number } = {},
): ramp.Tones<Steps> {
	if (!Number.isSafeInteger(steps) || steps < 2 || steps > 256)
		throw new RangeError(`steps must be a whole number from 2 to 256, got ${steps}`);
	if (!Number.isFinite(shift) || shift < 0)
		throw new RangeError(`shift must be a number from 0, got ${shift}`);
	let [red, green, blue, alpha] = rgbaOf(color);
	let base = Color.rgb(red / 255, green / 255, blue / 255).toOklch();
	let middle = Math.floor(steps / 2);
	let isGray = base.c < 0.005;
	let tones = Array.from({ length: steps }, (_, index) => {
		if (index === middle) return hexOf([red, green, blue, alpha]);
		let isShadow = index < middle;
		let far = isShadow ? (middle - index) / middle : (index - middle) / (steps - 1 - middle);
		let toward = isShadow ? COLD : WARM;
		let turn = turnTo(base.h, toward);
		let hue = isGray ? toward : base.h + Math.sign(turn) * Math.min(Math.abs(turn), shift * far);
		let lightness = isShadow ? base.l * (1 - 0.58 * far) : base.l + (1 - base.l) * 0.82 * far;
		let chroma = base.c * (1 - (isShadow ? 0.3 : 0.5) * far);
		if (shift > 0) chroma = Math.max(chroma, TINGE * far);
		return hexOf(
			rgbaOf(
				Color.oklch(lightness, chroma, hue, alpha / 255)
					.toGamut()
					.toString("hex"),
			),
		);
	});
	return tones as unknown as ramp.Tones<Steps>;
}

/** The types of {@link ramp}. */
export namespace ramp {
	/** As many colors as steps, so each can be taken by its place. */
	export type Tones<Steps extends number, Found extends string[] = []> = number extends Steps
		? ReadonlyArray<string>
		: Found["length"] extends Steps
			? Readonly<Found>
			: Tones<Steps, [...Found, string]>;
}
