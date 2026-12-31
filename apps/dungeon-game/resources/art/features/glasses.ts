/**
 * Round glasses, whose frame goes over the hair. It goes with any face and any hairstyle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

/** Round glasses. */
export const GLASSES = sidesOf({
	down: [9, ["...GGG....GGG...", "..G...GGGG...G..", "..G...G..G...G..", "...GGG....GGG..."]],
	side: [9, ["..........GGG...", "......GGGG...G..", ".........G...G..", "..........GGG..."]],
});
