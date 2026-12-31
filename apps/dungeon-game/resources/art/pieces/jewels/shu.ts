/**
 * The jewel of the set of Shu: a ring, with something of its own in the setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SILVER } from "./metals";
import { ring } from "./mounting";

/** A ring of silver with a gust of wind. */
export const SHU_JEWEL = ring(
	["..www...", ".wnnnw..", ".w..wnw.", "....wnw.", "wwwwwn..", "wnnnn...", ".www.ww."],
	{ metal: SILVER, colors: { wind: "#ffffff", sky: "#70b8f8" }, keys: { w: "wind", n: "sky" } },
);
