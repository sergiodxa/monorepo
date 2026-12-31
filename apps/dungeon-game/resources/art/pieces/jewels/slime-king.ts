/**
 * The jewel of the set of the slime king: a ring, with something of its own in the setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ring } from "./mounting";

/** A ring of slime with a slime on it. */
export const SLIME_KING_JEWEL = ring(
	["...gg...", "..gwgG..", ".gwggGG.", ".gkggkG.", "gggggGGD", "GGGGGGDD"],
	{
		metal: ["#c8ff98", "#58c050", "#2c7840"],
		colors: {
			shine: "#ffffff",
			slime: "#a8f078",
			"dark slime": "#58c050",
			"deep slime": "#2c7840",
			eye: "#1c4430",
		},
		keys: { w: "shine", g: "slime", G: "dark slime", D: "deep slime", k: "eye" },
	},
);
