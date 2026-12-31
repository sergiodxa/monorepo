/**
 * The face of the Live Bomb: two cross eyes, and the mouth it grits its teeth in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import { only } from "../../../creatures/figure";

import { COLORS } from "./colors";

/** The colors of the bomb with its outline and the white of its teeth. */
const PALETTES = only({ ...COLORS, o: "#1d1626", w: "#ffffff" });

/** The face, by what the bomb is up to. */
export const FACE = new Sprite({
	frames: {
		waiting: Bitmap.parse(["xo....ox", "xxo..oxx", "xxx..xxx", "........", "..xxxx.."], {
			palettes: PALETTES,
		}),
		hurt: Bitmap.parse(["x.x..x.x", ".x....x.", "x.x..x.x", "........", "...xx..."], {
			palettes: PALETTES,
		}),
		tired: Bitmap.parse(["........", "xxx..xxx", "........", "........", "...xx..."], {
			palettes: PALETTES,
		}),
		bursting: Bitmap.parse(["ww....ww", "wow..wow", "www..www", "........", ".wowowo."], {
			palettes: PALETTES,
		}),
		burning: Bitmap.parse(["xo....ox", "xxo..oxx", "xxx..xxx", "........", ".wowowo."], {
			palettes: PALETTES,
		}),
	},
});
