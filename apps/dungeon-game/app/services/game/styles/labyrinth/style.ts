/**
 * The groups that wait in the Labyrinth and what it lays in its rooms. Without any, its floors have those of
 * the stratum around it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

/** The style, as the generator of the floors reads it. */
export const LABYRINTH = defineStyle({ id: "labyrinth", parties: [] });
