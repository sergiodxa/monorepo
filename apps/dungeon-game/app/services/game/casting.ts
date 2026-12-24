/**
 * Magic inside the running game: what the spells see of the room, how their hits land, what the growth
 * learns from them, and the zones that equipment leaves where it strikes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "./engine";
import type { GrowthEffects } from "./growth/effects";
import type { Blow, SpellEvent, SpellWorld } from "./magic/field";
import type { MagicStats } from "./magic/progress";
import type { Controls, Foe, Progress, Property } from "./types";

import { FIXED_STEP } from "./balance";
import { FACINGS, facingOf } from "./combat";
import { amountOf } from "./gear";
import { skilledBlow, tell } from "./growing";
import { masteryOf, worthOf } from "./growth/layers";
import { magicStatsOf } from "./magic/progress";
import { SPELLBOOK } from "./magic/spells";
import { hurt } from "./strikes";
import { shockedWith } from "./world/conditions";
import { hitDummy } from "./yard";

/**
 * What the character's magic is capable of: its power comes from every point ever earned, and its mana
 * from the ones that count for mastery, like the rest of what a level is worth.
 */
export function magicOf(
	{ attributes, growth }: Pick<Progress, "attributes" | "growth">,
	effects: GrowthEffects,
): MagicStats {
	let { chant, echo, power } = magicStatsOf(worthOf(growth, attributes).magic, effects);
	let { mana, recovery } = magicStatsOf(masteryOf(growth, attributes).magic, effects);
	return { chant, echo, mana, power, recovery };
}

/** Lands a spell on a foe. Lightning also reaches everyone in the same water. */
function strike(game: Game, foe: Foe, blow: Blow): boolean {
	if (foe.isDummy === true) {
		hitDummy(game, foe, blow.push);
		return true;
	}
	let { bite, hit, push, spell, stagger } = blow;
	let isGear = blow.isGear === true;
	let skill = isGear
		? { isCritical: false, power: 1 }
		: skilledBlow(game, foe, { with: "spell", isFinisher: false });
	let about = {
		bite,
		harm: isGear ? ("returned" as const) : ("spell" as const),
		isCritical: skill.isCritical,
	};
	let landing = { ...hit, power: hit.power * skill.power };
	let others =
		SPELLBOOK[spell].element === "lightning" ? shockedWith(game.room, foe, game.room.foes) : [];
	let landed = hurt(game, foe, landing, stagger, { ...about, push });
	if (landed) for (let other of others) hurt(game, other, landing, stagger, about);
	return landed;
}

/** What the spells of a game see and touch. It follows the character from room to room. */
export function createSpellWorld(
	game: Game,
	{ note, random }: { note: (event: SpellEvent) => void; random: () => number },
): SpellWorld {
	return {
		get room() {
			return game.room;
		},
		get hero() {
			return game.hero;
		},
		random,
		strike: (foe, blow) => strike(game, foe, blow),
		learn: (amount) => game.train("magic", amount),
		emit(event) {
			note(event);
			if (event.kind !== "cast" || game.practice !== null) return;
			tell(game, { kind: "cast", isBasic: SPELLBOOK[event.spell].rank === "basic" });
		},
	};
}

/** Runs the magic for a step, after the character has moved, so a weapon wins over a spell pressed with it. */
export function stepMagic(
	game: Game,
	world: SpellWorld,
	{ cancel = false, move, spells = [] }: Controls,
): void {
	let { aim, hero, magic, magicStats, progress } = game;
	let isMoving = move.x !== 0 || move.y !== 0;
	let before = magic.direction;
	magic.step(
		world,
		{
			spells,
			cancel,
			move,
			stick: aim.stick,
			front: isMoving ? move : FACINGS[hero.facing],
			free: hero.action.kind === "free" && hero.guard === null,
		},
		{ god: progress.god, stats: magicStats, seconds: FIXED_STEP },
	);
	if (magic.direction !== before) {
		hero.facing = facingOf(magic.direction);
		aim.spend();
	} else if (magic.aimed?.isChosen === true) hero.facing = facingOf(magic.aimed.direction);
	if (cancel) aim.spend();
}

/** What the properties of a hit do with magic: mana back, and a zone on the floor under the foe. */
export function enchant(
	{ magic }: Game,
	foe: Foe,
	{ power, properties }: { power: number; properties: ReadonlyArray<Property> },
): void {
	magic.restore(amountOf(properties, "mana"));
	let seconds = amountOf(properties, "area");
	if (seconds <= 0) return;
	let has = (effect: Property["effect"]) => amountOf(properties, effect) > 0;
	let kind = has("stun") ? ("charge" as const) : ("fire" as const);
	magic.field.scorch(foe, { kind: has("slow") ? "ice" : kind, power, seconds });
}
