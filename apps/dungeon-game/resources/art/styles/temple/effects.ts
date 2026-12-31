/**
 * What moves in the temple: the water that pours from the floodgate, the bandage of the Mummy, and the picture on
 * the floor that is the Mosaic Guard before it rises.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { bandage } from "./effects/bandage";
import { effectsPicture } from "./effects/effects-picture";
import { leak } from "./effects/leak";
import { pour } from "./effects/pour";

/** The effects of the temple. */
export const TEMPLE_EFFECTS: StyleEffects = {
	"temple/pour": pour,
	"temple/leak": leak,
	"temple/bandage": bandage,
	"temple/picture": effectsPicture,
};
