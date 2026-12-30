/**
 * Makes a foe where it waits, with its strength, its color and its resistance already decided by the
 * floor it is met on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BarLimits } from "../kings/reign";
import type { Foe, FoeSpecies, Vector } from "../types";

import { FOE_SHIELD, STRONG } from "../balance";
import { MELTING } from "../kings/balance";
import { isKing } from "../kings/kinds";
import { reignAt } from "../kings/reign";
import { powerAt } from "../lords/balance";
import { isLord } from "../lords/kinds";
import { WEIGHT as HEAD_WEIGHT } from "../tiamat/balance";
import { isHead } from "../tiamat/kinds";

import type { Trait } from "./traits";

import { hasBar, isBoss } from "./bosses";
import { mightAt, protectionAt, toughnessAt } from "./depth";
import { isLone } from "./guardian";
import { createMind } from "./mind";
import { isNamedDragon, WEIGHT } from "./named-dragons";
import { SPECIES } from "./species";

/** What makes a foe different from the rest of its species. */
export interface FoeOptions {
	strong?: boolean;
	rare?: boolean;
	/** The floor it is met on, which decides how hard it hits and resists. */
	floor?: number;
	/** Whether a boss changes at half of its life to the way of fighting it keeps for later meetings. */
	isFurious?: boolean;
	/** What it has on top of its species; each one shows on its body. */
	traits?: ReadonlyArray<Trait>;
}

/** The first species, whose armor wears by the plain power of each hit. */
const FIRST: ReadonlySet<FoeSpecies> = new Set<FoeSpecies>(["skeleton", "archer", "bat", "guard"]);

/** How much the armor of a boss, a wanderer and a guardian wears, against a common foe's: only a long fight wears it out. */
const LASTING_WEAR = 0.3;

/** What one that waits deep multiplies its power by and how its bar gives way, or null for one its floor alone decides. */
function weightOf(species: FoeSpecies, floor: number): (BarLimits & { might: number }) | null {
	if (isKing(species)) return reignAt(floor);
	if (isLord(species)) return powerAt(floor);
	if (isHead(species)) return HEAD_WEIGHT;
	return isNamedDragon(species) ? WEIGHT : null;
}

/**
 * A foe standing where it waits. Armor of the species met after the first ones wears by the share of it
 * a hit is worth, so it lasts the same number of hits on every floor of the first stratum and below.
 */
export function createFoe(
	id: number,
	species: FoeSpecies,
	at: Vector,
	{ strong = false, rare = false, floor = 1, isFurious = false, traits = [] }: FoeOptions = {},
): Foe {
	let stats = SPECIES[species];
	let deeper = floor - 1;
	let lasts = (1 + deeper * FOE_SHIELD.floor) * (strong ? FOE_SHIELD.strong : 1);
	if (rare) lasts *= FOE_SHIELD.rare;
	let tougher = protectionAt(floor);
	let protection = stats.protection * tougher * (strong ? STRONG.protection : 1);
	let isSteady = isBoss(species);
	let wear = (isSteady || isLone(species) ? LASTING_WEAR : 1) / tougher;
	let armor = { protection, condition: 1, ...(FIRST.has(species) ? {} : { wear }) };
	let wounds = stats.life + (strong && !isSteady ? STRONG.wounds - 1 : 0);
	let life = hasBar(species) ? stats.life * tougher : wounds;
	let reign = weightOf(species, floor);
	let foe: Foe = {
		id,
		species,
		strong,
		rare,
		might: (strong ? STRONG.power : 1) * mightAt(floor) * (reign?.might ?? 1),
		shield: stats.shield === undefined ? null : 1,
		shieldWear: FOE_SHIELD.wear / Math.min(FOE_SHIELD.most, lasts) / (stats.shield ?? 1),
		turning: 0,
		x: at.x,
		y: at.y,
		facing: "down",
		action: { kind: "idle", time: 0 },
		stamina: 100,
		armor,
		life,
		burning: 0,
		slowed: 0,
		poisoned: 0,
		soaked: 0,
		noticed: 0,
		surprised: false,
		walked: 0,
	};
	foe.mind = createMind(foe, {
		hidden: stats.hides === true,
		toughness: toughnessAt(floor),
		...(reign === null ? {} : { limits: reign }),
	});
	if (traits.length > 0) foe.traits = traits;
	if (isFurious) foe.mind.second = 2;
	if (species === "fallen") foe.mind.potions = 1;
	if (species === "slime-king") foe.slime = { variant: "slime", girth: 1, size: MELTING.largest };
	return foe;
}
