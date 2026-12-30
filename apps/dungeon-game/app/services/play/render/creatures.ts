/**
 * The creatures and the bosses of the strata below: which pose each is in, how the states it suffers
 * color it, what is seen of one that hides, and the body of one that has just fallen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";

import type { Foe, FoeSpecies } from "~/app/services/game/types";
import type { CreaturePose } from "~/resources/art/creatures/creature";

import { isBoss } from "~/app/services/game/foes/bosses";
import { isAshes } from "~/app/services/game/foes/falls";
import { SPECIES } from "~/app/services/game/foes/species";
import { isTired, signalOf } from "~/app/services/game/foes/state";
import { isStone } from "~/app/services/game/foes/stone";
import { isEmptyHanded } from "~/app/services/game/foes/throws";
import { isKing } from "~/app/services/game/kings/kinds";
import { isLord } from "~/app/services/game/lords/kinds";
import { craftOf } from "~/app/services/game/styles/crafts";
import { isSoaked } from "~/app/services/game/weapons/effects";
import { POSES } from "~/resources/art/creatures/creature";
import { CREATURES } from "~/resources/art/creatures/index";
import { lookOf } from "~/resources/art/creatures/kings/index";
import { SIZES, stepOf } from "~/resources/art/creatures/kings/slime-king";
import { snap } from "~/resources/art/sprite";
import { styleCreatureOf } from "~/resources/art/styles/creatures";

import { grownBy } from "../foe-size";

import type { Cracks } from "./cracks";
import type { Brush, Scene } from "./scene";
import type { Tone } from "./studio";

import { BODY } from "./aftermath";
import { castShadow } from "./brush";
import { crackStepOf } from "./cracks";
import { heavyPosture } from "./heavy";
import { restingPosture } from "./pastimes";
import { drawCreatureAt, drawEffectAt, isCreature } from "./studio";

/** The distance a creature covers in each frame of its walk, in units. */
export const STRIDE = 7;

/** The seconds a creature keeps walking after its last step, so its legs do not stop between two. */
const HALT = 0.08;

/** The seconds a hit leaves a foe in white. */
const FLASH = 0.09;

/** Whoever counts the distance they walk. */
type Walker = Pick<Foe, "walked">;

/** How far each one had walked when it was last seen to move, and when that was. */
const WALKS = new WeakMap<Walker, { walked: number; since: number }>();

/** A pose and which of its frames shows now. */
export interface Posture {
	pose: CreaturePose;
	frame: number;
}

/** The frame of a pose some seconds after it began. */
export function played(pose: CreaturePose, seconds: number): Posture {
	let { frames, loops, rate } = POSES[pose];
	let passed = Math.max(0, Math.floor(seconds * rate));
	return { pose, frame: loops ? passed % frames : Math.min(frames - 1, passed) };
}

/** Whether somebody is on the move, by the distance they have covered since the last frames. */
export function isMoving(foe: Walker, time: number): boolean {
	let last = WALKS.get(foe);
	if (last === undefined || last.walked !== foe.walked) {
		WALKS.set(foe, { walked: foe.walked, since: last === undefined ? -Infinity : time });
		return last !== undefined;
	}
	return time - last.since < HALT;
}

/** The poses only one species has, by the id of what it does. */
function posesOf(species: FoeSpecies): Readonly<Record<string, CreaturePose>> | undefined {
	return lookOf(species)?.poses;
}

/** What a foe does as an attack goes on: a roar, a roll and a drink have poses of their own. */
function actingPose(species: FoeSpecies, move: string): CreaturePose {
	let own = posesOf(species)?.[move];
	if (own !== undefined) return own;
	if (move === "roll" || move === "drink") return move;
	return move === "roar" ? "signal" : "attack";
}

/** Whether a foe waits on purpose for a blow it will answer. */
function isPoised({ action, species }: Foe): boolean {
	if (action.kind !== "act") return false;
	return SPECIES[species].moves.some(({ id, kind }) => id === action.move && kind === "poise");
}

/** The shares of its rise that a body still lies there for, and that it is on its knees until. */
const RISE = { lies: 0.35, kneels: 0.75 } as const;

/** Whether a body has begun to get up but still lies as it did, drawn by the room and not as a foe. */
export function isLying({ action }: Pick<Foe, "action">): boolean {
	if (action.kind !== "act" || action.move !== "rise") return false;
	return action.time < action.length * RISE.lies;
}

/** How a body gets up: on its knees first, and then on its feet with its head down. */
function risingPosture({ length, time }: Foe["action"] & { kind: "act" }): Posture {
	return { pose: time < length * RISE.kneels ? "yield" : "tired", frame: 0 };
}

/** The pose of a foe now. */
export function postureOf(foe: Foe, time: number): Posture {
	let { action, mind } = foe;
	let walks = isMoving(foe, time);
	let heavy = isCreature(foe.species) ? heavyPosture(foe, CREATURES[foe.species]) : null;
	if (heavy !== null && !isPoised(foe)) return heavy;
	if (action.kind === "windup") {
		let share = signalOf(foe) ?? 0;
		let { move = "" } = action;
		let call =
			isKing(foe.species) || isLord(foe.species) ? posesOf(foe.species)?.[move] : undefined;
		return { pose: call ?? "signal", frame: share < 0.25 ? 0 : 1 };
	}
	if (action.kind === "charge") return played("attack", action.time);
	if (isAshes(foe)) return { pose: "fall", frame: 1 };
	if (action.kind === "act" && action.move === "rise") return risingPosture(action);
	if (isPoised(foe)) return { pose: "guard", frame: 0 };
	if (action.kind === "act") return played(actingPose(foe.species, action.move), action.time);
	if (action.kind === "stagger") return { pose: "stagger", frame: 0 };
	if (action.kind === "yield") return played("yield", action.time);
	if (isTired(foe)) return played("tired", action.time);
	if (mind?.guarding === true) return { pose: "guard", frame: 0 };
	let resting = restingPosture(foe);
	if (resting !== null) return resting;
	if (walks) return { pose: "walk", frame: Math.floor(foe.walked / STRIDE) % POSES.walk.frames };
	return played("idle", time + foe.id * 0.37);
}

/** The share of the time a body lies there after which it begins to move, before it gets up again. */
const STIRS = 0.6;

/** The color a foe takes now: white for the instant of a hit, or the one of the state it suffers. */
export function toneOf(foe: Foe): Tone | null {
	let { action, burning, poisoned, slowed } = foe;
	if (action.kind === "stagger" && action.time < FLASH) return "flash";
	if ((foe.mind?.gilded ?? 0) > 0) return "gilded";
	if ((foe.mind?.frozen ?? 0) > 0) return "frozen";
	if (isStone(foe)) return "stone";
	if (burning > 0) return "burning";
	if (slowed > 0) return "slowed";
	if (poisoned > 0) return "poisoned";
	return isSoaked(foe) ? "soaked" : null;
}

/** How large a creature is; a boss is already as large as it gets, but for a slime king, which shrinks. */
export function scaleOf(foe: Foe): number {
	if (foe.slime !== undefined) return foe.slime.size / SIZES[0];
	let grows = craftOf(foe.species)?.grows?.(foe) ?? 1;
	return isBoss(foe.species) ? 1 : grownBy(foe) * grows;
}

/** How much larger or smaller its pictures are drawn, where a slime king has one close to each of its sizes. */
function stretchOf(foe: Foe): number {
	return foe.slime === undefined ? scaleOf(foe) : foe.slime.size / SIZES[stepOf(foe.slime.size)]!;
}

/** The leap of a slime king: how high it goes, in units, and the shares of its time it rises and falls for. */
const LEAP = { height: 190, rises: 0.34, falls: 0.24 } as const;

/** Draws a slime king that leaps, up from where it was and down on the ring that marks where it lands. */
function drawLeap(brush: Brush, { game }: Scene, foe: Foe): void {
	if (foe.action.kind !== "act") return;
	let share = foe.action.time / foe.action.length;
	let rises = share < LEAP.rises;
	if (!rises && share < 1 - LEAP.falls) return;
	let left = rises ? share / LEAP.rises : (1 - share) / LEAP.falls;
	let mark = foe.mind?.marks.find(({ kind }) => kind === "slam") ?? foe;
	let { x, y } = rises ? foe : mark;
	drawCreatureAt(
		brush,
		foe,
		{ x: snap(x), y: snap(y - LEAP.height * left ** 2) },
		{ pose: "attack", frame: 1, size: stretchOf(foe), tone: null, god: game.progress.god },
	);
}

/** The cracks a foe shows now, or null for one whole or made of flesh. */
function cracksOn(foe: Foe, time: number): Cracks | null {
	let step = crackStepOf(foe);
	return step === 0 ? null : { species: foe.species, step, time };
}

/**
 * Draws a creature with its shadow, trembling while it prepares an attack, in the color of what it suffers
 * unless another one is asked for.
 */
export function drawCreature(
	brush: Brush,
	scene: Scene,
	foe: Foe,
	tone: Tone | null = toneOf(foe),
): void {
	let { game, time } = scene;
	let { action, mind, species, x, y } = foe;
	if (!isCreature(species) || isLying(foe)) return;
	if (mind?.hidden === true) {
		if (foe.slime !== undefined) return drawLeap(brush, scene, foe);
		let hint = iife(() => {
			if (action.kind !== "idle" && action.kind !== "hunt") return null;
			if (species === "spider" || species === "eel") return `sign/${species}`;
			return styleCreatureOf(species)?.hint ?? null;
		});
		if (hint !== null) drawEffectAt(brush, hint, { x, y }, { time: time + foe.id });
		return;
	}
	let size = scaleOf(foe);
	let { shadow } = CREATURES[species];
	if (shadow > 0) castShadow(brush, x, y, shadow * size);
	let isStirring = isAshes(foe) && action.time > (action as { length: number }).length * STIRS;
	let tremble = action.kind === "windup" || isStirring ? snap(Math.sin(time * 70)) : 0;
	drawCreatureAt(
		brush,
		foe,
		{ x: snap(x) + tremble, y: snap(y) },
		{
			...postureOf(foe, time),
			size: stretchOf(foe),
			tone,
			god: game.progress.god,
			cracks: cracksOn(foe, time),
			isUnarmed: isEmptyHanded(game.room, foe),
		},
	);
}

/** Draws a creature that has just fallen, which fades from the floor. */
export function drawBody(brush: Brush, { game, time }: Scene, foe: Foe, seconds: number): void {
	if (!isCreature(foe.species)) return;
	let { context } = brush;
	context.save();
	context.globalAlpha = Math.min(1, (BODY.stays - seconds) / BODY.fades);
	drawCreatureAt(
		brush,
		foe,
		{ x: snap(foe.x), y: snap(foe.y) },
		{
			...played("fall", seconds),
			size: stretchOf(foe),
			tone: seconds < FLASH ? "flash" : null,
			cracks: cracksOn(foe, time),
			god: game.progress.god,
		},
	);
	context.restore();
}
