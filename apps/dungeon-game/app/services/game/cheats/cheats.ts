/**
 * The cheats that change a playthrough. Each one leaves it as the game itself could have, so the day, the
 * jobs, the story and the missions go on from there, and marks it for good.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { CommissionRequest } from "../economy/state";
import type { Game } from "../engine";
import type { SpellId } from "../magic/spells";
import type { Attribute } from "../progress";
import type { Equipment, Foe, GodId } from "../types";

import { dismissForgotten } from "../allies/company";
import { fillBestiary } from "../bestiary/whole";
import { isBoss } from "../foes/bosses";
import { createFoe } from "../foes/create";
import { isLone } from "../foes/guardian";
import { isRenowned } from "../foes/state";
import { askingOf, choosingOf } from "../growth/prayer";
import { rise } from "../growth/rise";
import { hasRoomFor, putItem, roomIn } from "../inventory";
import { createGems } from "../items";
import { noteSpell } from "../library";
import { findMythic } from "../loot";
import { swapSpells } from "../magic/progress";
import { takenIn } from "../named/having";
import { leaveItem } from "../pack";
import { ATTRIBUTES, MAX_SCORE } from "../progress";
import { DEPTHS } from "../world/balance";
import { beatGuardian, isDoorOpen } from "../world/story";

import type { GEM_BAGS, PURSES } from "./balance";
import type { NamedRequest } from "./forge";
import type { LastingCheat } from "./state";

import { DEEPEST, LETTER, SPELL_LEVEL } from "./balance";
import { craftedFor, isHad, namedFor } from "./forge";

/** A change to the playthrough, with what it needs to know. */
export type Cheat =
	/** Goes to the entrance of a floor. */
	| { kind: "floor"; floor: number }
	/** Gives one of the purses, of coins or of crystals. */
	| { kind: "purse"; of: "coins" | "crystals"; amount: (typeof PURSES)[number] }
	/** Puts some gems in the bag, with the ones already there. */
	| { kind: "gems"; count: (typeof GEM_BAGS)[number] }
	/** Raises an attribute of the current level by a letter. */
	| { kind: "attribute"; attribute: Attribute }
	/** Every attribute at once, by a letter or up to the last one. */
	| { kind: "attributes"; to: "next" | "top" }
	/** Goes up a level, as the god grants it after a mission. */
	| { kind: "level" }
	| { kind: "god"; god: GodId }
	/** Puts a spell in a slot, at a level. */
	| { kind: "spell"; spell: SpellId; slot: number; level: number }
	/** Puts in the bag a piece made to measure. */
	| { kind: "craft"; request: CommissionRequest }
	/** Puts in the bag a piece with a name. */
	| { kind: "named"; request: NamedRequest }
	/** Fills in the whole bestiary. */
	| { kind: "bestiary" }
	/** Turns one that lasts on or off. */
	| { kind: "lasting"; cheat: LastingCheat; isOn: boolean };

/**
 * Why a cheat cannot be used now: the only life of the playthrough forbids all of them, and some wait for
 * a character who has begun, or who is on their feet. A piece also waits for room in the bag, and a name the
 * playthrough has comes out only once.
 */
export type Refusal = "hardcore" | "errand" | "fallen" | "full" | "had";

/** The kinds of cheat that wait until the Guild has registered the character, who gets their bag there. */
const WAITING: ReadonlySet<Cheat["kind"]> = new Set([
	"floor",
	"god",
	"craft",
	"named",
	"gems",
] as const);

/** Why a kind of cheat cannot be used now, or null when it can. */
export function refusalOf(game: Game, kind: Cheat["kind"]): Refusal | null {
	if (game.progress.world.hardcore) return "hardcore";
	if (game.hero.action.kind === "fallen") return "fallen";
	return game.errand !== null && WAITING.has(kind) ? "errand" : null;
}

/** Why one cheat, with all it asks for, cannot be used now, or null when it can. */
export function objectionTo(game: Game, cheat: Cheat): Refusal | null {
	let refusal = refusalOf(game, cheat.kind);
	if (refusal !== null) return refusal;
	if (cheat.kind === "gems") return hasRoomFor(game.progress, "bag", createGems()) ? null : "full";
	if (cheat.kind !== "craft" && cheat.kind !== "named") return null;
	if (cheat.kind === "named" && isHad(game, cheat.request.unique)) return "had";
	return roomIn(game.progress, "bag") === 0 ? "full" : null;
}

/** Uses a cheat and marks the playthrough, answering why not when it cannot be used. */
export function useCheat(game: Game, cheat: Cheat): Refusal | null {
	let refusal = objectionTo(game, cheat);
	if (refusal !== null) return refusal;
	game.progress.cheats = { ...game.progress.cheats, used: true };
	apply(game, cheat);
	game.magic.fit(game.magicStats);
	return null;
}

/** Does what a cheat is for. */
function apply(game: Game, cheat: Cheat): void {
	let { progress } = game;
	switch (cheat.kind) {
		case "floor":
			goTo(game, between(cheat.floor, 1, DEEPEST));
			break;
		case "purse":
			progress[cheat.of] += cheat.amount;
			break;
		case "gems":
			putItem(progress, "bag", createGems(cheat.count));
			break;
		case "attribute":
			raise(game, cheat.attribute, LETTER);
			break;
		case "attributes":
			for (let name of ATTRIBUTES) raise(game, name, cheat.to === "top" ? MAX_SCORE : LETTER);
			break;
		case "level":
			withoutMission(game, () => levelUp(game));
			game.prayer = askingOf(progress) ?? choosingOf(progress, game.seed);
			game.hero.stamina = game.effects.stamina;
			break;
		case "god":
			worship(game, cheat.god);
			break;
		case "spell":
			teach(game, cheat);
			break;
		case "craft":
			pack(game, craftedFor(game, cheat.request));
			break;
		case "named":
			pack(game, namedFor(game, cheat.request));
			break;
		case "bestiary":
			fillBestiary(game.seed, progress);
			break;
		case "lasting":
			progress.cheats = { ...progress.cheats, [cheat.cheat]: cheat.isOn };
			if (cheat.cheat === "passages") game.fitPassages();
			stepCheats(game);
			break;
	}
}

/** Puts a new piece in the bag, and counts it, so the next one has another id. */
function pack({ progress }: Game, piece: Equipment): void {
	progress.made++;
	putItem(progress, "bag", piece);
}

/** Raises an attribute by some points, as far as the last letter goes. */
function raise({ progress }: Game, attribute: Attribute, by: number): void {
	let score = Math.min(MAX_SCORE, progress.attributes[attribute] + by);
	progress.attributes = { ...progress.attributes, [attribute]: score };
}

/** The whole number closest to one inside two ends. */
function between(value: number, least: number, most: number): number {
	return Math.min(most, Math.max(least, Math.round(value) || least));
}

/**
 * Takes the character to a floor, by the town when they are inside a building. The Guild lets through whoever
 * has already been as deep, and the Abyss opens as it does when its guardian yields, who leaves their weapon.
 */
function goTo(game: Game, floor: number): void {
	let { hero, progress, seed } = game;
	if (game.place !== "floor") game.travelTo(0);
	hero.action = { kind: "free" };
	game.travel = null;
	let opens = floor > DEPTHS.last && !isDoorOpen(progress.world);
	if (opens) progress.world = beatGuardian(progress.world, progress.day).world;
	progress.deepest = Math.max(progress.deepest, floor);
	game.travelTo(floor);
	if (!opens) return;
	let making = { level: DEPTHS.last, taken: takenIn(game) };
	leaveItem(game, findMythic(seed, progress, making), game.hero);
}

/**
 * Makes a change that leaves the mission taken behind. The floor of a trip may hold its prey or its prize,
 * so the character begins the floor again, as if they had gone up to the town and come back.
 */
function withoutMission(game: Game, change: () => void): void {
	let { progress } = game;
	let { mission } = progress.growth;
	let below = mission.state === "taken" ? game.floor : 0;
	if (below > 0) {
		game.travel = null;
		game.travelTo(0);
	}
	if (mission.state !== "open")
		progress.growth = { ...progress.growth, mission: { state: "open", tries: mission.tries } };
	change();
	if (below > 0) game.travelTo(below);
}

/** Finishes the level in progress as it is, as winning a mission does. */
function levelUp(game: Game): void {
	let { progress, seed } = game;
	let { growth } = progress;
	let won = { state: "won", god: progress.god ?? "tyr", tries: growth.mission.tries } as const;
	let risen = rise({ ...growth, mission: won }, { attributes: progress.attributes, seed });
	if (isFailure(risen)) return;
	progress.attributes = risen.data.attributes;
	progress.growth = risen.data.growth;
}

/** Changes who the character worships, whose own mission then waits to be earned. */
function worship(game: Game, god: GodId): void {
	let { progress } = game;
	if (progress.god === god) return;
	if (progress.god !== null) {
		withoutMission(game, () => (progress.god = god));
		return;
	}
	game.chooseGod(god);
}

/**
 * Puts a spell in a slot at a level. One already in another slot changes places with what this one had, and
 * one that loses its slot takes along whoever it called.
 */
function teach(game: Game, { level, slot, spell }: Extract<Cheat, { kind: "spell" }>): void {
	let { library, magic } = game.progress;
	let { slots } = magic;
	if (slots[slot] === undefined) return;
	let known = slots.findIndex((one) => one?.spell === spell);
	if (known !== -1 && known !== slot) swapSpells(magic, known, slot);
	let forgotten = slots[slot]?.spell ?? spell;
	if (forgotten !== spell) dismissForgotten(game, forgotten);
	slots[slot] = { spell, level: between(level, 1, SPELL_LEVEL), uses: 0 };
	noteSpell(library, spell, { kind: "code" });
}

/** Keeps the lasting cheats working for a step: wounds close, stamina and mana are full and every foe is rare. */
export function stepCheats(game: Game): void {
	let { life, mana, rare, stamina } = game.progress.cheats;
	if (life && game.hero.action.kind !== "fallen") game.hero.wounds = 0;
	if (stamina) game.hero.stamina = game.effects.stamina;
	if (mana) game.magic.restore(Infinity);
	if (!rare || game.place !== "floor") return;
	for (let { foes } of game.rooms) for (let foe of foes) makeRare(foe, game.floor);
}

/** Turns a foe into the rare one of its species; a boss, a guardian, a rival or a veteran is one of a kind already. */
function makeRare(foe: Foe, floor: number): void {
	if (foe.rare || foe.isDummy === true || isBoss(foe.species)) return;
	if (isLone(foe.species) || isRenowned(foe)) return;
	foe.rare = true;
	let { shieldWear } = createFoe(foe.id, foe.species, foe, {
		floor,
		rare: true,
		strong: foe.strong,
	});
	foe.shieldWear = shieldWear;
}
