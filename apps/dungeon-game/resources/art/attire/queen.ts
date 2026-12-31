/**
 * The armor of Tiamat, as the character wears it: a crown of gold and horns with the ice of her white head standing on
 * it, a breastplate of her red scales over a golden belly, and boots of her green ones with claws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FeetAttire, HandsAttire } from "./attire";

export { QUEEN_COAT } from "./queen/coat";
export { QUEEN_CROWN } from "./queen/crown";

/** Her boots. */
export const QUEEN_BOOTS: FeetAttire = {
	tones: ["#a0e060", "#4ca044", "#205c38"],
	edge: "#dcd454",
	claws: "#fff4dc",
};

/** Her weapon as cestuses, over the fists. */
export const FANG_HANDS: HandsAttire = {
	tones: ["#c8b0e8", "#7c50b0", "#4c2454"],
	cuff: "#ffd870",
	claws: "#fff8e8",
};
