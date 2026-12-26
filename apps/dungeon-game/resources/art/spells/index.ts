/**
 * The drawings of magic, by the id of each spell. The parts of a spell are named after what it does with
 * them: it flies, lands, explodes or stays on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellId } from "~/app/services/game/magic/spells";

import type { Animation } from "./effect";

import { golem, skeletonArcher, skeletonMage, skeletonWarrior } from "./calling";
import { eclipse, mist, venomDart } from "./darkness";
import { rock, spikes } from "./earth";
import { fireball, meteor, wallOfFlames } from "./fire";
import { blizzard, icePrison, shard } from "./ice";
import { healing, rayOfLight, sanctuary } from "./light";
import { chainLightning, spark, storm } from "./lightning";
import { gust, hurricane, whirlwind } from "./wind";

/** Every animation of each spell. */
export const SPELL_ANIMATIONS = {
	fireball,
	"wall-of-flames": wallOfFlames,
	meteor,
	shard,
	blizzard,
	"ice-prison": icePrison,
	spark,
	"chain-lightning": chainLightning,
	storm,
	gust,
	whirlwind,
	hurricane,
	rock,
	spikes,
	"ray-of-light": rayOfLight,
	sanctuary,
	healing,
	"venom-dart": venomDart,
	mist,
	eclipse,
	golem,
	"skeleton-warrior": skeletonWarrior,
	"skeleton-archer": skeletonArcher,
	"skeleton-mage": skeletonMage,
} as const satisfies Readonly<Record<SpellId, Readonly<Record<string, Animation>>>>;
