/**
 * The helm made from Ladon, as the character wears it. From behind it is the front without its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { mirrored } from "../mirrored";

import { PALETTES } from "./ladon-palette";

/** The helm made from Ladon. */
export const LADON_HELM: CrownShape = {
	colors: PALETTES.default,
	gems: { y: "g", Y: "h", z: "G" },
	front: mirrored(
		Bitmap.parse(
			[
				"..q.....",
				".qq..q..",
				".qQ.qq.g",
				"g.qQqQgh",
				"hgqQqghy",
				"GhgqQhyY",
				"qGhqqGYY",
				"QqQGQqGz",
				".QQqQQqG",
			],
			{ palettes: PALETTES },
		),
		{ q: "Q", g: "h", h: "G", y: "Y" },
	),
	side: Bitmap.parse(
		[
			"....q....q......",
			"...qq...qq..q...",
			"..gqQ..gqQ.qq...",
			".ghqQ.ghqQ.qQg..",
			".hGqQqhGqQqQghyY",
			"ghgqqghgqqghgyYY",
			"hGhGqhGhGqhGhYYz",
			"qQqGQqQqGQqQqGz.",
			".QQqQQQqQQQqQQ..",
		],
		{ palettes: PALETTES },
	),
};
