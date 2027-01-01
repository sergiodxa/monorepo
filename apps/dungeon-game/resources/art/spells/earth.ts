/**
 * The spells of the earth: a stone that tumbles through the air and breaks, and the spikes that open the
 * floor, stand for a moment and crumble.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { EARTHQUAKE as QUAKE } from "~/app/services/game/magic/branches/earth/balance";

import { broken } from "./earth/broken";
import { cracked } from "./earth/cracked";
import { EARTH_RISES } from "./earth/earth-rises";
import { flight } from "./earth/flight";
import { rises } from "./earth/rises";
import { shaking } from "./earth/shaking";
import { sign } from "./earth/sign";
import { stones } from "./earth/stones";

/** The stone: it flies, breaks, and later on bursts into splinters. */
const ROCK = { flight, impact: broken(12, 5, 18), explosion: broken(28, 6, 16) };

/** The spikes: the floor opens, and they rise and crumble. */
const SPIKES = { sign, impact: rises };

/** The spell of the golem. */
const GOLEM = {
	rise: EARTH_RISES,
	falls: stones(26, 14),
	slam: stones(40, 16),
	explosion: stones(48, 26),
} as const;

/** The earthquake: the ground that shakes at its two sizes, and what it leaves open. */
const EARTHQUAKE = {
	area: shaking(QUAKE.radius),
	wide: shaking(QUAKE.wider),
	cracks: cracked,
};

/** What every spell of earth shows. */
export const EARTH_ANIMATIONS = {
	rock: ROCK,
	spikes: SPIKES,
	earthquake: EARTHQUAKE,
	golem: GOLEM,
} as const;
