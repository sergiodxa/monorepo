/**
 * The mantle won from the Nemean lion on the shoulders of whoever wears it, from every side, as the same parts the rest
 * of a figure is made of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { MANTLE as ROWS } from "../../trophies";
import { sidesOf } from "../part";

/** The mantle, which goes over the clothes and under the hands. */
export const MANTLE = sidesOf({ down: [14, ROWS.down], side: [14, ROWS.side], up: [14, ROWS.up] });
