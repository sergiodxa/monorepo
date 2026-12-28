/**
 * Who comes in and when. What the dungeon holds decides who tends to come and how often, and luck decides
 * the moment, so nobody can tell when the next group arrives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Rival, State, Visitor } from "./state";
import type { ClassId } from "./types";

import {
	ARRIVAL,
	BAIT,
	CHEST,
	CLASSES,
	DEEPER,
	LEVEL,
	RISE,
	RIVALS,
	SPECIES,
	WORD,
} from "./balance";
import { healthAt } from "./combat";
import { depthOf } from "./depth";
import { freeSpot } from "./movement";
import { NAMES } from "./names";
import { createBody, nextNumber, steps } from "./state";
import { STEPS_PER_SECOND } from "./types";

/** Somebody about to come in. */
export type Recruit = Omit<Rival, "ready">;

/** What the dungeon offers, by what it is. */
export interface Bait {
	treasure: number;
	belongings: number;
	ether: number;
	monsters: number;
}

/** Measures what calls people in. Only a chest they could walk to counts, and a larger room counts more. */
export function measureBait(state: State): Bait {
	let { world, paths } = state;
	let treasure = 0;
	for (let chest of state.chests) {
		let piece = world.tiles[chest]?.piece;
		if (!piece || !Number.isFinite(paths.between(state.entrance, chest))) continue;
		treasure += piece.gold * (1 + CHEST.baitEach * piece.space) * BAIT.gold;
	}
	let belongings = 0;
	for (let left of world.belongings) belongings += left.worth * BAIT.belongings;
	let monsters = 0;
	for (let guard of world.monsters)
		monsters += SPECIES[guard.species].cost * guard.level * BAIT.monsters;
	return { treasure, belongings, ether: world.ether * BAIT.ether, monsters };
}

/** The whole of a bait in one number. */
function sumOf(bait: Bait): number {
	return bait.treasure + bait.belongings + bait.ether + bait.monsters;
}

/** How much of the usual wait passes each step: more bait and more survivors to tell of it bring people sooner. */
function haste(state: State): number {
	let bait = Math.min(BAIT.most, 1 + sumOf(measureBait(state)) / BAIT.doubles);
	return (bait * (WORD.least + WORD.spread * state.word)) / (ARRIVAL.every * STEPS_PER_SECOND);
}

/** How much each class is drawn: warriors by strong monsters, mages by éter, thieves by gold, clerics by the dead. */
function drawOf(state: State, bait: Bait): Record<ClassId, number> {
	return {
		warrior: 1 + bait.monsters / 40,
		mage: 0.6 + bait.ether / 35,
		thief: 0.4 + (bait.treasure + bait.belongings) / 80,
		cleric: 0.4 + state.mourning * 0.25,
	};
}

/** Picks a class by its weight. */
function drawClass(state: State, weights: Record<ClassId, number>): ClassId {
	let ids: ClassId[] = ["warrior", "mage", "thief", "cleric"];
	let total = ids.reduce((sum, id) => sum + weights[id], 0);
	let roll = state.random.arrivals.float(0, total);
	for (let id of ids) {
		roll -= weights[id];
		if (roll < 0) return id;
	}
	return "warrior";
}

/** A name nobody inside or remembered has. */
function drawName(state: State, taken: readonly string[]): string {
	let used = new Set([
		...taken,
		...state.world.adventurers.map((one) => one.name),
		...state.world.animas.map((one) => one.name),
		...state.rivals.map((one) => one.name),
	]);
	let free = NAMES.filter((name) => !used.has(name));
	return state.random.arrivals.pick(free.length > 0 ? free : NAMES);
}

/** Decides who comes this time. */
function recruit(state: State): Recruit[] {
	let { world } = state;
	let random = state.random.arrivals;
	let bait = measureBait(state);
	let past = world.tally.groups;
	let people =
		RISE.first + past * RISE.people + bait.monsters * RISE.lairPeople + random.float(-1, 1);
	let count = Math.min(4, Math.max(1, Math.round(people)));
	let rise = past * RISE.level + bait.monsters * RISE.lairLevel + depthOf(state) * DEEPER.level;
	let weights = drawOf(state, bait);
	let party: Recruit[] = [];
	for (let place = 0; place < count; place++) {
		let ready = state.rivals.filter((rival) => rival.ready <= world.step);
		if (ready.length > 0 && random.bool(RIVALS.chance)) {
			let { ready: _, ...rival } = random.pick(ready);
			state.rivals = state.rivals.filter((one) => one.name !== rival.name);
			party.push(rival);
			weights[rival.class] *= 0.35;
			continue;
		}
		let id = drawClass(state, weights);
		weights[id] *= 0.35;
		let level = Math.floor(1 + rise * random.float(1 - RISE.luck, 1 + RISE.luck));
		party.push({
			name: drawName(
				state,
				party.map((one) => one.name),
			),
			class: id,
			level: Math.min(LEVEL.highest, Math.max(1, level)),
			kills: 0,
			escapes: 0,
		});
	}
	return party;
}

/** Lets a group in through the entrance. */
export function enter(state: State, party: readonly Recruit[]): void {
	let { world } = state;
	let random = state.random.groups;
	let group = `g${nextNumber(state)}`;
	let visitors = party.map((one): Visitor => {
		let seq = nextNumber(state);
		let health = healthAt(CLASSES[one.class], one.level);
		let at = freeSpot(state, state.entrance);
		let visitor: Visitor = {
			...createBody(seq, at),
			id: `a${seq}`,
			class: one.class,
			name: one.name,
			group,
			x: at.x,
			y: at.y,
			direction: "x+",
			pose: "stand",
			poseSteps: 0,
			health,
			maxHealth: health,
			level: one.level,
			held: 0,
			gold: 0,
			drained: 0,
			escapes: one.escapes,
			intent: "explore",
			kills: one.kills,
			job: null,
			worked: 0,
			mend: 0,
			rite: 0,
			sated: false,
		};
		world.adventurers.push(visitor);
		return visitor;
	});
	world.groups.push({
		id: group,
		members: visitors.map((visitor) => visitor.id),
		courage: 1,
		fleeing: false,
		size: visitors.length,
		since: world.step,
		seen: new Uint8Array(world.tiles.length),
		goal: null,
		taker: null,
		trap: null,
		trapUntil: 0,
		ignored: [],
		nerve: random.float(0.9, 1.2),
		aim: random.float(-0.3, 0.8),
		escaped: 0,
		killed: 0,
		gold: 0,
		drained: 0,
	});
	world.tally.groups += 1;
	state.events.push({
		type: "entered",
		group,
		classes: party.map((one) => one.class),
		rivals: party.filter((one) => one.escapes > 0).map((one) => one.name),
	});
}

/** Brings the next group closer, and lets it in when its moment comes. */
export function awaitGroups(state: State): void {
	let { world } = state;
	if (!world.open || world.groups.length >= ARRIVAL.together) return;
	state.pressure += world.tally.groups === 0 ? 1 / steps(ARRIVAL.every) : haste(state);
	if (state.pressure < state.threshold) return;
	state.pressure = 0;
	state.threshold = state.random.arrivals.float(ARRIVAL.least, ARRIVAL.most);
	enter(state, recruit(state));
}
