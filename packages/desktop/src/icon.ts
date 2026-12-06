/**
 * The app icon: one square PNG, 1024px or larger, scaled with `sips` into every size
 * an `.iconset` holds and packed by `iconutil` into the `.icns` Finder and the Dock read,
 * so an app ships a sharp icon from a single source image.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdir } from "node:fs/promises";
import { join } from "node:path";

import type { AnyCommandContext } from "@sdxc/cli";

import { exit } from "@sdxc/cli";
import { isFailure, wrap } from "@sdxc/result";

/** The smallest source image, so the 512pt @2x size is never upscaled. */
const MINIMUM_ICON_SIZE = 1024;

/** The point sizes an `.iconset` holds, each at @1x and @2x. */
const ICON_SIZES = [16, 32, 128, 256, 512];

/**
 * Writes `destination` (an `.icns`) from the PNG at `source`, scaling it in `scratch`.
 * Answers exit 2 for an image that is not a square PNG of at least 1024px, exit 1 when
 * `sips` or `iconutil` fails, and `null` once the icon is written.
 */
export async function buildIcon(
	ctx: AnyCommandContext,
	source: string,
	destination: string,
	scratch: string,
): Promise<ReturnType<typeof exit> | null> {
	let probed = await ctx.exec(
		["sips", "-g", "format", "-g", "pixelWidth", "-g", "pixelHeight", source],
		{ stdio: "collect" },
	);
	if (isFailure(probed)) return exit(2, `Cannot read the icon ${source}`);
	let format = /format:\s*(\S+)/.exec(probed.data.stdout)?.[1];
	let width = Number(/pixelWidth:\s*(\d+)/.exec(probed.data.stdout)?.[1]);
	let height = Number(/pixelHeight:\s*(\d+)/.exec(probed.data.stdout)?.[1]);
	if (format !== "png" || width !== height || width < MINIMUM_ICON_SIZE) {
		return exit(
			2,
			`The icon ${source} must be a square PNG of at least ${MINIMUM_ICON_SIZE}px; it is a ${format ?? "unknown"} of ${width}x${height}`,
		);
	}

	let iconset = join(scratch, "AppIcon.iconset");
	let created = await wrap(() => mkdir(iconset, { recursive: true }));
	if (isFailure(created)) return exit(1, `Cannot write ${iconset}: ${created.error.message}`);
	for (let [file, pixels] of iconsetFiles()) {
		let scaled = await ctx.exec(
			["sips", "-z", String(pixels), String(pixels), source, "--out", join(iconset, file)],
			{ stdio: "collect" },
		);
		if (isFailure(scaled)) return exit(1, `sips failed: ${scaled.error.message}`);
	}
	let packed = await ctx.exec(["iconutil", "-c", "icns", iconset, "-o", destination], {
		stdio: "stderr",
	});
	if (isFailure(packed)) return exit(1, `iconutil failed: ${packed.error.message}`);
	return null;
}

/** Every file an `.iconset` holds with its size in pixels, as `iconutil` names them. */
export function iconsetFiles(): [string, number][] {
	return ICON_SIZES.flatMap((size): [string, number][] => [
		[`icon_${size}x${size}.png`, size],
		[`icon_${size}x${size}@2x.png`, size * 2],
	]);
}
