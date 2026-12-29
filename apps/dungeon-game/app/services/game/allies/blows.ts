/**
 * The attacks an ally takes from the foe it was: a run through whoever is ahead, blows that land one after
 * another on the floor, a dive that comes up under a foe and shots that leave in a row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { directionTo, facingOf } from "../combat";
import { isAwake, isDodging } from "../foes/state";
import { isBlocked, move } from "../movement";
import { isInSight } from "../world/geometry";

import type { AllyData, SlamNumbers } from "./ally";
import type { Ally } from "./state";

import { ALLY_EFFECTS } from "./balance";
import { hitFoe } from "./hits";
import { hasEffect } from "./state";

/** How wide a figure is for a blow that lands near it. */
const WIDE = 6;

/** What an ally does while its attack goes on. */
interface Going {
	/** Seconds since it began, and how many of those are this step's. */
	time: number;
	seconds: number;
	aim: Vector;
	/** The share of the ally's power it has, under 1 for the second of two in a row. */
	share?: number;
}

/** Hits every foe that fights around a point, away from it, and answers which ones it could. */
function strikeAround(game: Game, ally: Ally, at: Vector, radius: number): Foe[] {
	let reached = game.room.foes.filter(
		(foe) =>
			(isAwake(foe) || foe === ally.target) &&
			!isDodging(foe) &&
			Math.hypot(foe.x - at.x, foe.y - at.y) <= radius,
	);
	let landed = reached.filter((foe) =>
		hitFoe(game, ally, foe, { direction: directionTo(at, foe) }),
	);
	if (landed.length > 0 && ally.stuns <= 0) ally.stuns = ALLY_EFFECTS.stunEvery;
	return reached;
}

/** Runs ahead for a step and hits each foe on the way once. Answers whether something solid stopped it. */
function run(
	game: Game,
	ally: Ally,
	{ runs }: AllyData,
	{ aim, seconds, share = 1 }: Going,
): boolean {
	let far = runs!.speed * seconds;
	ally.walked += far;
	let met = move(game.room, ally, { x: aim.x * far, y: aim.y * far }, { foe: true });
	for (let foe of game.room.foes.slice()) {
		if (ally.leapt.includes(foe) || isDodging(foe)) continue;
		if (!isAwake(foe) && foe !== ally.target) continue;
		if (Math.hypot(foe.x - ally.x, foe.y - ally.y) >= runs!.touch) continue;
		ally.leapt.push(foe);
		let landed = hitFoe(game, ally, foe, { direction: aim, share });
		if (landed && ally.stuns <= 0) ally.stuns = ALLY_EFFECTS.stunEvery;
	}
	return met;
}

/** Where the blow of a slam with this number lands. A line starts ahead of it. */
function spotOf(
	ally: Ally,
	{ apart, at, count, shape }: SlamNumbers,
	{ aim, index }: { aim: Vector; index: number },
): Vector {
	let foe = ally.target;
	let ahead = foe === null ? { x: ally.x + aim.x * apart, y: ally.y + aim.y * apart } : foe;
	if (at === "self" && index === 0 && shape !== "line") return { x: ally.x, y: ally.y };
	if (shape === "line")
		return { x: ally.x + aim.x * apart * (index + 1), y: ally.y + aim.y * apart * (index + 1) };
	if (shape === "ring") {
		let angle = (index / count) * Math.PI * 2;
		return { x: ally.x + Math.cos(angle) * apart, y: ally.y + Math.sin(angle) * apart };
	}
	return { x: ahead.x, y: ahead.y };
}

/** Which of several blows in a row falls in this step, or null between two. */
function blowNow({ time, seconds }: Going, { count, gap }: { count: number; gap: number }) {
	if (time <= seconds) return 0;
	if (gap <= 0) return null;
	let index = Math.floor(time / gap);
	return index > Math.floor((time - seconds) / gap) && index < count ? index : null;
}

/** Lands the blow of a slam that falls in this step. */
function slam(game: Game, ally: Ally, { slams }: AllyData, going: Going): void {
	let { count, gap, radius: least, wider = least } = slams!;
	let radius = hasEffect(ally, "reach") ? wider : least;
	let index = blowNow(going, { count, gap });
	if (index === null) return;
	let spot = spotOf(ally, slams!, { aim: going.aim, index });
	game.emit("ally-slam", spot, { ally: ally.kind, radius });
	strikeAround(game, ally, spot, radius + WIDE);
}

/** Comes up under the foe an ally dived for, where it stands now. */
function emerge(game: Game, ally: Ally, radius: number): void {
	let foe = ally.target;
	if (foe !== null && isInSight(game.room, ally, foe) && !isBlocked(game, foe)) {
		Object.assign(ally, { x: foe.x, y: foe.y });
	}
	game.emit("ally-slam", ally, { ally: ally.kind, radius });
	strikeAround(game, ally, ally, radius + WIDE);
}

/** Whether what an ally does now goes on for a while, instead of landing all at once. */
export function isLasting({ form }: Pick<Ally, "form">): boolean {
	let { dives, runs, shot, slams } = form;
	return (dives ?? runs ?? slams) !== undefined || (shot?.times ?? 1) > 1;
}

/**
 * Advances an attack that lasts by a step, and answers whether it goes on. `shoot` lets out one of the shots
 * of those that leave in a row.
 */
export function goThrough(game: Game, ally: Ally, going: Going, shoot: () => void): boolean {
	let { form } = ally;
	let isOver = going.time >= form.strike;
	if (form.runs !== undefined) return !run(game, ally, form, going) && !isOver;
	if (form.slams !== undefined) slam(game, ally, form, going);
	else if (form.dives !== undefined) {
		if (isOver) emerge(game, ally, form.dives.radius);
	} else if (form.shot !== undefined) {
		let { gap = 0, times = 1 } = form.shot;
		if (blowNow(going, { count: times, gap }) !== null) shoot();
	}
	return !isOver;
}

/**
 * Chooses what an ally attacks a foe with: the next of its attacks that reaches from here, or else the next
 * one it can walk up to use.
 */
export function chooseForm(ally: Ally, foe: Foe): void {
	let { forms, turn } = ally;
	if (forms.length < 2) return;
	let far = Math.hypot(foe.x - ally.x, foe.y - ally.y);
	let inTurn = forms.map((_, index) => forms[(turn + index) % forms.length]!);
	let open = inTurn.filter(({ from = 0 }) => far >= from);
	let form = open.find(({ reach }) => far <= reach) ?? open[0] ?? inTurn[0]!;
	ally.form = form;
	ally.facing = facingOf(directionTo(ally, foe));
}
