/**
 * What the Loom draws over its floor: a web that holds, one that catches fire, what is left of either, and the thread
 * that gives away a Spiderling on the ceiling.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { thread } from "./effects/thread";
import { web } from "./effects/web";
import { webCut } from "./effects/web-cut";
import { webLit } from "./effects/web-lit";

/** The effects of the Loom. */
export const LOOM_EFFECTS: StyleEffects = {
	"loom/web": web,
	"loom/web-lit": webLit,
	"loom/web-cut": webCut,
	"loom/thread": thread,
};
