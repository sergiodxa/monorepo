/**
 * Every case the raster benchmarks time: the steps of a 1200 × 630 social card on their own and
 * together, each drawn from a fresh canvas to RGBA bytes by this package, pureimage, and the
 * native `@napi-rs/canvas` and `@resvg/resvg-js` as references. `vp test bench` reads this list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "../../../scripts/bench-images/suite.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";

import type { Scene } from "./scenes.js";

import { preparePureImage, prepareRaster, prepareResvg, prepareSkia } from "./backends.js";
import { SCENES } from "./scenes.js";

/** One scene drawn by every library; each library's setup runs once, outside the timing. */
function sceneCase(name: string, scene: () => Scene): BenchCase {
	return defineCase({
		name,
		input: () => {
			let built = scene();
			return {
				raster: prepareRaster(built),
				pureimage: preparePureImage(built),
				skia: prepareSkia(built),
				resvg: prepareResvg(built),
			};
		},
		libraries: [
			{ name: "@sdxc/raster", run: (input) => input.raster() },
			{ name: "pureimage", package: "pureimage", run: (input) => input.pureimage() },
			{
				name: "@napi-rs/canvas",
				title: "@napi-rs/canvas {version} (native Skia)",
				package: "@napi-rs/canvas",
				native: true,
				run: (input) => input.skia(),
			},
			{
				name: "@resvg/resvg-js",
				title: "@resvg/resvg-js {version} (native, from SVG)",
				package: "@resvg/resvg-js",
				native: true,
				run: (input) => input.resvg(),
			},
		],
	});
}

/** The card's steps and the whole card, 1200 × 630, one table per runtime. */
export const SUITE: Suite = {
	layout: "tables",
	cases: [
		sceneCase("Linear gradient, full canvas", SCENES.linear),
		sceneCase("Radial gradient to transparent, full canvas", SCENES.radial),
		sceneCase("Solid fill + 24 rounded rects + 4 hairlines", SCENES.panels),
		sceneCase("10 photos minified into rounded slots", SCENES.photos),
		sceneCase("Text: 3-line title, description, site", SCENES.text),
		sceneCase("Masked hairline grid + translucent layer", SCENES.groups),
		sceneCase("Whole card", SCENES.card),
	],
};
