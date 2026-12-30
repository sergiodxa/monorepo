/**
 * What the rest of the game and the foes themselves ask about one: whether it is awake, covered, tired
 * or out of reach, how hard it hits now, and which attacks its phase gives it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, FoeSpecies, HeroAction, Vector } from "../types";

import { BOSS_BAR } from "../balance";
import { MELTING } from "../kings/balance";
import { SWAY } from "../magic/balance";
import { isHead } from "../tiamat/kinds";

import type { Move } from "./moves";
import type { Manner, Phase, Species } from "./species";

import { phasesOf } from "./adventurer";
import { hasBar, isBoss } from "./bosses";
import { isLone } from "./guardian";
import { mindOf } from "./mind";
import { SPECIES } from "./species";

/** What a caller's song multiplies while it lasts. */
export const ROUSED = { power: 1.25, speed: 1.2 } as const;

/**
 * How many foes may prepare an attack at once, from near or far, how many beside a boss, which attacks when
 * it wants, and the least seconds between two of them. The character answers two attacks at once at most.
 */
const AT_ONCE = { foes: 2, beside: 1, apart: 0.2 } as const;

/** What the character does with a weapon in hand, which other adventurers answer. */
const THREATS: ReadonlySet<HeroAction["kind"]> = new Set<HeroAction["kind"]>([
	"swing",
	"spin",
	"charge",
]);

/** The numbers of a species before depth: how it moves, what it resists and its attacks. */
export function statsOf(species: FoeSpecies): Species {
	return SPECIES[species];
}

/** How far from its feet the body of a foe with a size of its own goes, in pixels; zero for the rest. */
export function bulkOf({ slime }: Pick<Foe, "slime">): number {
	return slime === undefined ? 0 : slime.size * MELTING.body;
}

/** How far beyond the feet of a foe a hit of the character still lands, in pixels; zero for most. */
export function graceOf(foe: Pick<Foe, "slime" | "species">): number {
	return Math.max(statsOf(foe.species).grace ?? 0, bulkOf(foe) * 0.8);
}

/** Where the attacks of a foe start: where it stands, for most of them. */
export function mouthOf(foe: Foe): Vector {
	return foe.mind?.mouth ?? foe;
}

/** Whether a blow that covers some places reaches a foe, by where it stands or by any side of its grace. */
export function isCovered(foe: Foe, covers: (at: Vector) => boolean): boolean {
	if (foe.mind?.raised === true) return false;
	let grace = graceOf(foe);
	if (covers(foe)) return true;
	if (grace === 0) return false;
	let { x, y } = foe;
	let sides = [
		{ x: x - grace, y },
		{ x: x + grace, y },
		{ x, y: y - grace },
		{ x, y: y + grace },
	];
	return sides.some(covers);
}

/** Whether a foe has a name of its own for what it did: a rival, a veteran or one somebody asked about. */
export function hasName({ request, rival, veteran }: Foe): boolean {
	return (request ?? rival ?? veteran) !== undefined;
}

/** Whether a common foe fights as one of a kind, which hits alone never push or interrupt. */
export function isRenowned({ rival, veteran }: Foe): boolean {
	return (rival ?? veteran) !== undefined;
}

/** Whether a foe already knows the character is there and still fights. */
export function isAwake(foe: Foe): boolean {
	return foe.action.kind !== "idle" && foe.action.kind !== "yield";
}

/** Whether a foe waits out of sight for the character to pass, and lets the others wake alone. */
export function isHiding(foe: Foe): boolean {
	return foe.action.kind === "idle" && foe.mind?.hidden === true;
}

/** Whether a foe is out of sight: waiting, up on the ceiling, under water or lost in the dark. */
export function isUnseen(foe: Foe): boolean {
	return foe.mind?.hidden === true;
}

/** Whether a foe cannot see the character, for being inside a mist or just out of one. */
export function isLost(foe: Foe): boolean {
	return (foe.mind?.lost ?? 0) > 0;
}

/** Whether a foe takes the others for the character, so it fights them. */
export function isConfused(foe: Foe): boolean {
	return (foe.mind?.confused ?? null) !== null;
}

/** The share of a push of the wind a foe gives in to, from 0 for one fixed to the floor to 1. */
export function swayOf({ isGiant, species, strong }: Foe): number {
	if (SPECIES[species].speed === 0) return 0;
	if (isBoss(species) || isLone(species)) return SWAY.lone;
	if (isGiant === true) return SWAY.giant;
	return strong ? SWAY.strong : SWAY.common;
}

/** Whether a foe gave up, so no hit counts on it any more. */
export function isBeaten(foe: Foe): boolean {
	return foe.mind?.beaten === true;
}

/**
 * Whether hits pass by a foe: it is rolling, getting up from the floor, under water, up on the ceiling or
 * lost in the dark.
 */
export function isDodging(foe: Foe): boolean {
	let { action, mind } = foe;
	if (action.kind !== "act") return false;
	return action.move === "roll" || action.move === "rise" || mind?.hidden === true;
}

/** Whether a foe still has a shield, a bark or a plate, which slows its turns. */
export function hasShield(foe: Foe): boolean {
	return foe.shield !== null && foe.shield > 0;
}

/**
 * Whether a foe's shield covers its front: always, attacking and resting too, but off balance. Those who
 * fight as adventurers cover themselves only while they hold it up.
 */
export function isGuarding(foe: Foe): boolean {
	if (!hasShield(foe) || foe.action.kind === "stagger") return false;
	return mannerOf(foe) !== "duel" || foe.mind?.guarding === true;
}

/** Whether a foe is resting because its stamina ran out. */
export function isTired(foe: Foe): boolean {
	return foe.action.kind === "rest" && foe.action.length === Infinity;
}

/** The phase of a foe's fight, from 0, which changes how a boss looks. */
export function phaseOf(foe: Foe): number {
	return foe.mind?.phase ?? 0;
}

/** How much of the signal of an attack has passed, from 0 to 1, or null while there is none. */
export function signalOf(foe: Foe): number | null {
	if (foe.action.kind !== "windup") return null;
	let { move } = foe.action;
	let { windup } = everyMove(foe).find(({ id }) => id === move) ?? SPECIES[foe.species].moves[0]!;
	return Math.min(1, foe.action.time / windup);
}

/** Whether a foe is one of those that count as stronger than the rest: a strong one, or a boss. */
export function isStronger(foe: Foe): boolean {
	return foe.strong || isBoss(foe.species);
}

/** What every hit on a foe is divided by before its shield, its armor and its weight answer it. */
export function toughnessOf(foe: Foe): number {
	return foe.mind?.toughness ?? 1;
}

/** The life a foe had when the fight began: wounds, or the whole bar of a boss that has one. */
export function fullLifeOf(foe: Foe): number {
	if (hasBar(foe.species)) return mindOf(foe).whole;
	let { life } = SPECIES[foe.species];
	return foe.strong && !isBoss(foe.species) ? life + 1 : life;
}

/** What is left of a boss's life bar, from 1 to 0, or null for a foe that shows none. */
export function barOf(foe: Foe): number | null {
	if (!hasBar(foe.species)) return null;
	return Math.min(1, Math.max(0, foe.life / mindOf(foe).whole));
}

/** The life at which a boss with a bar changes how it fights. */
export function turningPointOf(foe: Foe): number {
	return mindOf(foe).whole * BOSS_BAR.turns;
}

/** Whether a boss with a bar still has to change at half of it, which no hit takes it past. */
function isBeforeHalf(foe: Foe): boolean {
	return !isHead(foe.species) && mindOf(foe).phase === 0 && foe.life >= turningPointOf(foe);
}

/** What a hit takes from a life bar, by its power, or what an ailment does when it has none. */
function drainOf(foe: Foe, bite: number, power: number | null): number {
	let { limits, whole } = mindOf(foe);
	let drain =
		power === null
			? bite * limits.ailing * whole
			: Math.min(
					limits.most * whole,
					power * (Math.min(1, bite) + Math.max(0, bite - 1) * BOSS_BAR.finer),
				);
	if (!isBeforeHalf(foe)) return drain;
	return Math.min(drain, foe.life - turningPointOf(foe));
}

/**
 * The life a hit takes from a foe, by the wounds it is worth, its power and what its type multiplies them
 * by; without a power it is an ailment. A boss with a bar loses power, which has the type counted already,
 * and the last one loses a wound at most. Neither loses anything between two phases.
 */
export function biteOf(
	foe: Foe,
	bite: number,
	{ factor = 1, power = null }: { factor?: number; power?: number | null } = {},
): number {
	if (isBeaten(foe)) return 0;
	if (!isBoss(foe.species)) return bite * factor;
	if (foe.mind?.turning === true) return 0;
	if (hasBar(foe.species)) return drainOf(foe, power === null ? bite * factor : bite, power);
	return Math.min(1, (bite < 0.5 ? bite / 5 : bite) * factor);
}

/** The phases of the last fight, by the god the character chose; made once for each. */
const LAST_FIGHT = new Map<string | null, ReadonlyArray<Phase>>();

/** The phase a boss is in, or null for a species with a single way of fighting. */
function currentPhase(foe: Foe, god: string | null = null): Phase | null {
	let { phases } = SPECIES[foe.species];
	if (foe.species === "forerunner") {
		let known = LAST_FIGHT.get(god) ?? phasesOf(god);
		LAST_FIGHT.set(god, known);
		phases = known;
	}
	return phases?.[phaseOf(foe)] ?? null;
}

/** The attacks a foe has now. */
export function movesOf(game: Game, foe: Foe): ReadonlyArray<Move> {
	return foe.moves ?? currentPhase(foe, game.progress.god)?.moves ?? SPECIES[foe.species].moves;
}

/** The attacks a foe has in its phase, whichever god the character chose. */
function everyMove(foe: Foe): ReadonlyArray<Move> {
	return foe.moves ?? currentPhase(foe)?.moves ?? SPECIES[foe.species].moves;
}

/** An attack by its name; one from an earlier phase answers the first of this one. */
export function moveOf(game: Game, foe: Foe, id: string | undefined): Move {
	let moves = movesOf(game, foe);
	return moves.find((move) => move.id === id) ?? moves[0]!;
}

/** The attack a phase opens with, if it has one. */
export function openingOf(game: Game, foe: Foe): Move | null {
	let opens = currentPhase(foe, game.progress.god)?.opens;
	return opens === undefined ? null : moveOf(game, foe, opens);
}

/** How a foe moves between attacks now. */
export function mannerOf(foe: Foe): Manner {
	return currentPhase(foe)?.manner ?? SPECIES[foe.species].manner;
}

/** How fast a foe walks now, in pixels per second. */
export function speedOf(foe: Foe): number {
	let speed = (currentPhase(foe)?.speed ?? SPECIES[foe.species].speed) * (foe.mind?.haste ?? 1);
	return (foe.mind?.roused ?? 0) > 0 ? speed * ROUSED.speed : speed;
}

/** The power of an attack of a foe, with what its depth, its strength and a song give it. */
export function powerOf(foe: Foe, move: Pick<Move, "power"> = {}): number {
	let roused = (foe.mind?.roused ?? 0) > 0 ? ROUSED.power : 1;
	let { force = 1 } = foe.mind ?? {};
	return SPECIES[foe.species].power * foe.might * (move.power ?? 1) * roused * force;
}

/** The others a foe fights beside right now. */
export function companyOf(game: Game, foe: Foe): Foe[] {
	return game.room.foes.filter((other) => other !== foe && isAwake(other) && !mindOf(other).hidden);
}

/** Whether the character is striking close enough to reach a point. */
export function isThreatened(game: Game, at: Vector): boolean {
	let { hero } = game;
	return THREATS.has(hero.action.kind) && Math.hypot(hero.x - at.x, hero.y - at.y) < 48;
}

/** The seconds since each of the others began to prepare an attack on the character, calls aside. */
function attackersBeside(game: Game, foe: Foe): number[] {
	return game.room.foes.flatMap((other) => {
		if (other === foe || other.action.kind !== "windup" || isConfused(other)) return [];
		return moveOf(game, other, other.action.move).kind === "call" ? [] : [other.action.time];
	});
}

/** Whether as many others as the character can answer are already about to attack; a confused foe never waits. */
export function isSurrounding(game: Game, foe: Foe): boolean {
	if (isConfused(foe)) return false;
	let hasBoss = game.room.foes.some(({ species }) => isBoss(species));
	return attackersBeside(game, foe).length >= (hasBoss ? AT_ONCE.beside : AT_ONCE.foes);
}

/** Whether a foe has to hold its attack: too many are coming, or another one has only just begun. */
export function isCrowded(game: Game, foe: Foe): boolean {
	let isSudden =
		!isConfused(foe) && attackersBeside(game, foe).some((time) => time < AT_ONCE.apart);
	let isResting = foe.isHorde === true && (game.room.horde?.rests ?? 0) > 0;
	return isResting || isSudden || isSurrounding(game, foe);
}
