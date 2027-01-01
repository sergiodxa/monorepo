/**
 * The spells of ice: a splinter that flies, a storm of snow in a circle, and the crystals that close on
 * somebody and break, with the frozen floor they leave,
 * and the being that spreads the cold around itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { blizzardOf } from "./ice/blizzard-of";
import { cracks } from "./ice/cracks";
import { flight } from "./ice/flight";
import { freezes } from "./ice/freezes";
import { frost } from "./ice/frost";
import { ground } from "./ice/ground";
import { hold } from "./ice/hold";
import { rise } from "./ice/rise";
import { shatter } from "./ice/shatter";

/** The splinter: it flies, and it breaks on what it hits. */
const SHARD = { flight, impact: shatter(12, 4, 18) };

/** The storm of snow, at the size it starts with and at the one it grows to. */
const BLIZZARD = { area: blizzardOf(36), wide: blizzardOf(50) };

/** The crystals: they rise, hold, crack just before the end and break, and may leave the floor frozen. */
const ICE_PRISON = {
	rise,
	hold,
	cracks,
	impact: shatter(24, 5, 16),
	explosion: shatter(40, 6, 16),
	area: ground,
};

/** The being of ice: it rises between crystals, chills the floor around it and breaks. */
const ICE_ELEMENTAL = {
	rise: freezes,
	aura: frost,
	impact: shatter(16, 5, 18),
	falls: shatter(24, 6, 14),
	explosion: shatter(50, 7, 14),
};

/** What every spell of ice shows. */
export const ICE_ANIMATIONS = {
	shard: SHARD,
	blizzard: BLIZZARD,
	"ice-prison": ICE_PRISON,
	"ice-elemental": ICE_ELEMENTAL,
} as const;
