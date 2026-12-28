/**
 * What a drawn figure provides: a body and the stances of each pose, in the order they are shown.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pose } from "~/app/services/game/types";

import type { Body, Stance } from "./rig";

/** A body with one list of stances for each pose. The last stance is followed by the first. */
export interface Poses extends Record<Pose, Stance[]> {
	body: Body;
	/** Picks the grain of its surfaces. */
	seed: number;
}
