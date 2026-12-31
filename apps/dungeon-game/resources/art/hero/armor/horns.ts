/**
 * The horns won from the Minotaur on the head of whoever wears them, from every side, as the same parts the rest of a
 * figure is made of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { HORNS as ROWS } from "../../trophies";
import { sidesOf } from "../part";

/** The horns over their band. `H` is the shadow it throws, on whatever is under it. */
export const HORNS = sidesOf(ROWS);
