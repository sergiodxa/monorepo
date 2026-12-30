/**
 * Who comes with the character: calling an ally, taking them all through doors and stairs, letting them
 * go when the trip ends, and what a save keeps of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { SpellId } from "../magic/spells";
import type { FoeSpecies, Vector } from "../types";

import { faceBoss } from "../companions/company";
import { isParting } from "../companions/escorts";
import { leaveKneeling } from "../companions/kneeling";
import { settle } from "../companions/mate";
import { isMet } from "../guildmates/others/fighting";
import { ownOf } from "../magic/objects";
import { knownSpell } from "../magic/progress";
import { isBlocked } from "../movement";
import { happen } from "../named/named";
import { powerWith } from "../named/using";
import { isClear } from "../world/geometry";

import type { AllyKind } from "./kinds/index";
import type { Ally, Teammate } from "./state";

import { ALLY_EFFECTS, COMPANY } from "./balance";
import { ALLIES } from "./kinds/index";
import { createAlly, eventOf, hasEffect } from "./state";

/** The allies as a save keeps them, each standing where it was. */
export interface SavedAlly extends Vector {
	kind: AllyKind;
	level: number;
	/** What is left of its life, from 1 to 0. */
	life: number;
	isWoven?: boolean | undefined;
	/** Whether it has already looked after the character. */
	hasRescued?: boolean | undefined;
	/** The species it was, for a foe that rose again. */
	species?: FoeSpecies | undefined;
}

/** How far around the character to look for a free place, in pixels, from the nearest. */
const RINGS = [COMPANY.beside, 36, 50, 12] as const;

/** The nearest place around a point where an ally can stand and that a straight line reaches, if any. */
function spotAround(
	game: Game,
	at: Vector,
	{ first, isShared }: { first: number; isShared: boolean },
): Vector | null {
	for (let ring of RINGS) {
		for (let step = 0; step < 8; step++) {
			let angle = Math.PI / 2 + ((first * 3 + step) * Math.PI) / 4;
			let spot = { x: at.x + Math.cos(angle) * ring, y: at.y + Math.sin(angle) * ring };
			let isTaken = game.allies.some((ally) => Math.hypot(ally.x - spot.x, ally.y - spot.y) < 14);
			if ((isShared || !isTaken) && !isBlocked(game, spot) && isClear(game.room, at, spot)) {
				return spot;
			}
		}
	}
	return null;
}

/**
 * A free place beside a point, reached from it without crossing a wall. A doorway has room for two in front
 * of it, so whoever comes after them stands beside those, always inside the room.
 */
export function placeBeside(game: Game, at: Vector, first = 0): Vector {
	let free = spotAround(game, at, { first, isShared: false });
	if (free !== null) return free;
	let inside = spotAround(game, at, { first, isShared: true });
	if (inside === null) return { x: at.x, y: at.y };
	return spotAround(game, inside, { first, isShared: false }) ?? inside;
}

/**
 * Calls an ally at a point, in place of the one its spell had called before. Where nobody fights with their
 * weapons, as in the yard, it rises and goes at once.
 */
export function callAlly(
	game: Game,
	kind: AllyKind,
	at: Vector,
	of: Pick<Ally, "isWoven" | "level">,
): void {
	if (game.place !== "floor") {
		game.emit("ally-left", at, { ally: kind });
		return;
	}
	dismiss(game, kind);
	let spot = isBlocked(game, at) ? placeBeside(game, game.hero) : at;
	let species = kind === "raised" ? game.lastBeaten : null;
	let ally = createAlly(kind, spot, { ...of, species });
	ally.left = timeOf(game, ally);
	ally.isShielded = powerWith(game.progress.gear, "wards") === true;
	game.allies = [...game.allies, ally];
	game.emit("ally-rose", ally, { ally: kind });
	happen(game, "ally-called", { at: ally, ally });
}

/** An ally that comes by itself for a while, beside those the spells call and without taking the place of any. */
export function callHelper(
	game: Game,
	{ isCub = false, kind, level, seconds, species = null }: Helper,
	at: Vector = placeBeside(game, game.hero),
): void {
	if (game.place !== "floor") return;
	game.allies = game.allies.filter(({ helps }) => helps !== kind);
	let ally = createAlly(kind, at, { level, species });
	Object.assign(ally, { helps: kind, left: seconds, isCub });
	game.allies = [...game.allies, ally];
	game.emit("ally-rose", ally, { ally: kind });
}

/** Who comes to help: as strong as its spell at a level, for some seconds, as the species it was. */
interface Helper {
	kind: AllyKind;
	level: number;
	seconds: number;
	species?: FoeSpecies | null;
	isCub?: boolean;
}

/** Seconds a new ally stands: more once its spell endures, and with the object of its branch in the hands. */
function timeOf({ magicStats }: Game, ally: Ally): number {
	let { lasts = Infinity, spell } = ally.form;
	return (
		lasts * (hasEffect(ally, "endure") ? ALLY_EFFECTS.endure : 1) * ownOf(magicStats, spell).lasts
	);
}

/** Lets the ally a spell called before go, with the helpers of its kind left beside the character. */
function dismiss(game: Game, kind: AllyKind): void {
	letGo(
		game,
		game.allies.filter(
			(ally) => ally.mate === null && ally.helps === undefined && ally.kind === kind,
		),
	);
}

/** Lets some of the allies go. */
function letGo(game: Game, gone: ReadonlyArray<Teammate>): void {
	game.allies = game.allies.filter((ally) => !gone.includes(ally));
	for (let ally of gone) game.emit("ally-left", ally, eventOf(ally));
}

/**
 * Lets the ally of a spell go once it is forgotten, so there are never more than the slots can call. Whoever
 * a set brought stays for its seconds, since it answers to what the character wears.
 */
export function dismissForgotten(game: Game, spell: SpellId): void {
	let isGone = ({ helps, kind, mate }: Teammate) =>
		mate === null && helps === undefined && ALLIES[kind].spell === spell;
	letGo(game, game.allies.filter(isGone));
}

/** Lets every ally go and forgets who could rise, as when the trip ends or the character falls. */
export function dismissAll(game: Game): void {
	game.lastBeaten = null;
	game.allies = [];
	game.darts = [];
}

/**
 * Has the allies come out beside the character in the room they have just gone into, ready to fight. One
 * that only stands where it rose stays behind.
 */
export function bringAllies(game: Game): void {
	leaveKneeling(game);
	let company = game.allies.filter(
		(ally) => ally.form.isStill !== true && !isParting(ally) && !isMet(ally),
	);
	game.leftAlone = 0;
	game.struckIn = null;
	game.helping = null;
	game.allies = [];
	game.darts = [];
	for (let [index, ally] of company.entries()) {
		Object.assign(ally, placeBeside(game, game.hero, index));
		Object.assign(ally, {
			action: { kind: "free", time: 0 },
			target: null,
			order: null,
			stuck: 0,
			safe: 0,
			embers: [],
		});
		ally.given.clear();
		if (ally.kind === "companion") settle(ally.mate, ally);
		ally.facing = game.hero.facing;
		game.allies.push(ally);
	}
	faceBoss(game);
}

/** What a save keeps of the allies: the ones that stay until they fall. Whoever came for a while is gone in it. */
export function describeAllies({ allies }: Pick<Game, "allies">): SavedAlly[] {
	let lasting = allies.filter((ally): ally is Ally => ally.mate === null && ally.left === Infinity);
	return lasting.map(({ hasRescued, isWoven, kind, level, life, species, x, y }) => ({
		kind,
		level,
		life,
		x,
		y,
		...(isWoven ? { isWoven } : {}),
		...(hasRescued ? { hasRescued } : {}),
		...(species === null ? {} : { species }),
	}));
}

/**
 * Brings back the allies of a save whose spell is still known, one of each kind, beside the character when
 * their place is not free.
 */
export function restoreAllies(game: Game, saved: ReadonlyArray<SavedAlly>): void {
	for (let one of saved) {
		let { hasRescued = false, isWoven = false, kind, level, life, species = null, x, y } = one;
		if (
			life <= 0 ||
			knownSpell(game.progress.magic, ALLIES[kind].spell) === null ||
			game.allies.some((ally) => ally.mate === null && ally.kind === kind)
		)
			continue;
		let spot = isBlocked(game, { x, y }) ? placeBeside(game, game.hero) : { x, y };
		let ally = createAlly(kind, spot, {
			hasRescued,
			isWoven,
			level,
			life: Math.min(1, life),
			species,
		});
		ally.action = { kind: "free", time: 0 };
		game.allies.push(ally);
	}
}
