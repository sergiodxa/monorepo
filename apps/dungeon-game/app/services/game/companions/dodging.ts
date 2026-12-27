/**
 * How a companion looks after themselves: they see most of what is coming, walk off the places about to
 * hurt, raise a shield to a blow or roll away from it, and keep their feet off what nobody would step on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Companion, Teammate } from "../allies/state";
import type { Danger } from "../caution/dangers";
import type { Game } from "../engine";
import type { Vector } from "../types";

import { turnTo, walk } from "../allies/walking";
import { dangersOf } from "../caution/dangers";
import { isNasty } from "../caution/paths";
import { facingOf } from "../combat";
import { isBlocked } from "../movement";

import { CARE, ROLL } from "./balance";

/** The ways out somebody tries, as turns of the best one, in radians. */
const TURNS = [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2] as const;

/** Whether somebody saw a danger coming, which is decided once for each. */
function hasSeen({ mate }: Companion, { source }: Danger): boolean {
	let known = mate.seen.get(source);
	if (known !== undefined) return known;
	let isSeen = mate.random.next() < CARE.sees;
	mate.seen.set(source, isSeen);
	return isSeen;
}

/** A direction turned by an angle. */
function turned({ x, y }: Vector, angle: number): Vector {
	let [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	return { x: x * cos - y * sin, y: x * sin + y * cos };
}

/** The first way out with room at the end of it, near the one that was asked for. */
function clearWay(game: Game, ally: Companion, way: Vector, far: number): Vector | null {
	let ways = TURNS.map((turn) => turned(way, turn));
	let isFree = ({ x, y }: Vector) => {
		let spot = { x: ally.x + x * far, y: ally.y + y * far };
		return !isBlocked(game, spot) && !isNasty(game.room, spot);
	};
	return ways.find(isFree) ?? null;
}

/**
 * Has somebody answer the first danger they see coming. Answers whether that is all they do in this step:
 * they walk off, roll, or stand behind their shield.
 */
export function lookOut(game: Game, ally: Companion, seconds: number): boolean {
	let { form, mate } = ally;
	for (let danger of dangersOf(game, ally)) {
		if (danger.left > CARE.walks || !hasSeen(ally, danger)) continue;
		let { from, isPlain, left, way } = danger;
		if (from !== null && form.guards.front < 1) {
			if (left > CARE.braces) continue;
			ally.facing = facingOf(from);
			mate.isBraced = true;
			return true;
		}
		if (left <= CARE.rolls && mate.winded <= 0) {
			let out = clearWay(game, ally, way, ROLL.speed * ROLL.time);
			if (out === null) continue;
			mate.winded = ROLL.rests;
			ally.facing = facingOf(out);
			turnTo(ally, { kind: "roll", time: 0, way: out });
			game.emit("dodge", ally);
			return true;
		}
		if (from !== null || (isPlain !== true && left < CARE.rolls)) continue;
		let out = clearWay(game, ally, way, 12);
		if (out === null) continue;
		walk(game, ally, out, form.speed, seconds);
		ally.facing = facingOf(out);
		return true;
	}
	return false;
}

/** Steps off spikes, spores, webs and anything else that hurts or holds whoever stands there. Answers whether they had to. */
export function stepOff(game: Game, ally: Teammate, seconds: number): boolean {
	if (!isNasty(game.room, ally)) return false;
	for (let far of [12, 24, 40]) {
		for (let step = 0; step < 8; step++) {
			let way = turned({ x: 0, y: 1 }, (step * Math.PI) / 4);
			let spot = { x: ally.x + way.x * far, y: ally.y + way.y * far };
			if (isBlocked(game, spot) || isNasty(game.room, spot)) continue;
			walk(game, ally, way, ally.form.speed, seconds);
			ally.facing = facingOf(way);
			return true;
		}
	}
	return false;
}
