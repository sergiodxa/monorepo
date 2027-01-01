/**
 * The spells of fire: the ball and its burst, the wall that is laid flame by flame, the rock from the
 * sky with its shadow and its explosion, and the fire it leaves on the floor, and the being that comes out of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { burst } from "./fire/burst";
import { ember } from "./fire/ember";
import { ends } from "./fire/ends";
import { flight } from "./fire/flight";
import { ground } from "./fire/ground";
import { kindles } from "./fire/kindles";
import { rock } from "./fire/rock";
import { shadow } from "./fire/shadow";
import { wallFlame } from "./fire/wall-flame";

/** The ball of fire: it flies, and it bursts, small at first and as wide as its explosion later on. */
const FIREBALL = { flight, impact: burst(12, 5, 20), explosion: burst(30, 6, 16) };

/** The wall of flames, one flame at a time: it rises, burns and goes out. */
const WALL_OF_FLAMES = {
	rise: wallFlame((frame) => 3 + frame * 2, 3, false),
	area: wallFlame((frame) => [8.6, 9.6, 9, 10][frame]!, 4, true),
	ends,
};

/** The rock from the sky: its shadow, its fall, its explosion and the fire it leaves. */
const METEOR = { shadow, flight: rock, impact: burst(42, 7, 14), area: ground };

/** The being of fire: it rises, leaves embers, strikes all around it and bursts. */
const FIRE_ELEMENTAL = {
	rise: kindles,
	embers: ember,
	falls: burst(20, 6, 14),
	slam: burst(38, 6, 16),
	explosion: burst(54, 7, 14),
};

/** What every spell of fire shows. */
export const FIRE_ANIMATIONS = {
	fireball: FIREBALL,
	"wall-of-flames": WALL_OF_FLAMES,
	meteor: METEOR,
	"fire-elemental": FIRE_ELEMENTAL,
} as const;
