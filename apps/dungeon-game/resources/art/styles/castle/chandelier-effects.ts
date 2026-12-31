/**
 * What the chandeliers of the castle look like: hanging from the dark by a chain, swinging as the chain gives way, and in
 * pieces on the floor. Each stands on the point of the floor it hangs over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { chandelier } from "./chandelier-effects/chandelier";
import { chandelierBreaks } from "./chandelier-effects/chandelier-breaks";
import { chandelierBroken } from "./chandelier-effects/chandelier-broken";
import { chandelierCreaks } from "./chandelier-effects/chandelier-creaks";
import { chandelierShade } from "./chandelier-effects/chandelier-shade";

/** The effects. */
export const CHANDELIER_EFFECTS: StyleEffects = {
	"castle/chandelier-shade": chandelierShade,
	"castle/chandelier": chandelier,
	"castle/chandelier-creaks": chandelierCreaks,
	"castle/chandelier-broken": chandelierBroken,
	"castle/chandelier-breaks": chandelierBreaks,
};
