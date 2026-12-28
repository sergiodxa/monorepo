/**
 * How a group decides together: where to go next, whether a trap ahead is worth a stop, and when what they
 * gathered is not worth what it is costing them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Band, State, Visitor } from "./state";

import { CHEST, CLASSES, COURAGE, DEEPER, DISARM, EXPLORE, RIVALS, WORD } from "./balance";
import { floorOfTile } from "./depth";
import { membersOf, steps, tileOf } from "./state";
import { isReady } from "./traps";
import { STEPS_PER_SECOND } from "./types";

/** Steps between two decisions of the same group. */
const DECIDES_EVERY = 15;

/** The gold somebody can still take. */
export function roomIn(visitor: Visitor): number {
	return Math.max(0, CLASSES[visitor.class].purse - visitor.gold);
}

/** The members in the order they walk: the warrior first, and the mage last. */
export function lineOf(state: State, band: Band): Visitor[] {
	return membersOf(state, band).toSorted((a, b) =>
		CLASSES[a.class].rank === CLASSES[b.class].rank
			? a.seq - b.seq
			: CLASSES[a.class].rank - CLASSES[b.class].rank,
	);
}

/** How far the gold of a chest is noticed from; a larger room shows it better. */
export function scentOf(space: number): number {
	return Math.min(CHEST.farthest, CHEST.scent + CHEST.scentEach * space);
}

/** The closest treasure the group knows about, as long as somebody can carry it. */
function findTreasure(state: State, line: readonly Visitor[], around: Int16Array): Band["goal"] {
	if (line.every((visitor) => roomIn(visitor) === 0)) return null;
	let { world } = state;
	let found: Band["goal"] = null;
	let closest = Number.POSITIVE_INFINITY;
	for (let chest of state.chests) {
		let piece = world.tiles[chest]?.piece;
		let distance = around[chest] ?? -1;
		if (!piece || piece.gold === 0 || distance === -1 || distance > scentOf(piece.space)) continue;
		if (distance >= closest) continue;
		closest = distance;
		found = { kind: "chest", tile: chest, about: null };
	}
	for (let left of world.belongings) {
		let tile = tileOf(state, left);
		let distance = around[tile] ?? -1;
		if (distance === -1 || distance > EXPLORE.belongings || distance >= closest) continue;
		closest = distance;
		found = { kind: "belongings", tile, about: left.id };
	}
	return found;
}

/** The next place the group has not seen, weighing how close it is against how close it is to the core. */
function findUnseen(state: State, band: Band, around: Int16Array): number | null {
	let toCore = state.paths.to(state.core);
	let best: number | null = null;
	let lowest = Number.POSITIVE_INFINITY;
	for (let tile = 0; tile < around.length; tile++) {
		let distance = around[tile] ?? -1;
		if (distance <= 0 || band.seen[tile] === 1 || tile === state.core) continue;
		if (state.world.tiles[tile]?.piece && state.chests.includes(tile)) continue;
		if (state.nests.includes(tile)) continue;
		let score = distance + band.aim * (toCore[tile] ?? 0);
		if (score >= lowest) continue;
		lowest = score;
		best = tile;
	}
	return best;
}

/** Decides where the group goes, or that there is nothing left to do here. */
function chooseGoal(
	state: State,
	band: Band,
	line: readonly Visitor[],
	leader: Visitor,
): Band["goal"] {
	let around = state.paths.to(tileOf(state, leader));
	for (let tile = 0; tile < around.length; tile++) {
		let distance = around[tile] ?? -1;
		if (distance >= 0 && distance <= EXPLORE.sees) band.seen[tile] = 1;
	}
	let toCore = around[state.core] ?? -1;
	let isReachable = toCore !== -1;
	let drinks = isReachable && line.some((visitor) => visitor.drained > 0);
	let treasure = drinks ? null : findTreasure(state, line, around);
	if (treasure) return treasure;
	let core: Band["goal"] = { kind: "core", tile: state.core, about: null };
	if (drinks || (isReachable && toCore <= EXPLORE.core)) return core;
	let unseen = findUnseen(state, band, around);
	if (unseen !== null) return { kind: "look", tile: unseen, about: null };
	return isReachable ? core : null;
}

/** The first trap ready to go off on the tiles just ahead of somebody. */
function findTrapAhead(
	state: State,
	visitor: Visitor,
	goal: number,
	ignored: readonly number[],
): number | null {
	let here = tileOf(state, visitor);
	for (let step = 0; step < DISARM.sees; step++) {
		let [next] = state.paths.closer(here, goal);
		if (next === undefined) return null;
		if (isReady(state, next) && !ignored.includes(next)) return next;
		here = next;
	}
	return null;
}

/** Lets a thief look ahead, and gives up on a trap that is taking too long. */
function watchForTraps(state: State, band: Band, line: readonly Visitor[], leader: Visitor): void {
	let { step } = state.world;
	if (band.trap !== null && (!isReady(state, band.trap) || step > band.trapUntil)) {
		if (step > band.trapUntil) band.ignored.push(band.trap);
		band.trap = null;
	}
	if (band.trap !== null || band.goal === null) return;
	if (!line.some((visitor) => visitor.class === "thief")) return;
	band.trap = findTrapAhead(state, leader, band.goal.tile, band.ignored);
	band.trapUntil = step + steps(DISARM.patience);
}

/** What is left of a group's courage: wounds and weariness against the gold it hopes for. */
function measureCourage(state: State, band: Band, line: readonly Visitor[]): number {
	let whole = 0;
	let level = 0;
	let gold = 0;
	let purse = 0;
	for (let visitor of line) {
		whole += visitor.health / visitor.maxHealth;
		level += visitor.level / line.length;
		gold += visitor.gold;
		purse += CLASSES[visitor.class].purse;
	}
	let wounds = 1 - whole / band.size;
	let steady = COURAGE.nerves / (1 + COURAGE.level * (level - 1));
	let nerves = Math.max(COURAGE.least, steady) * band.nerve;
	let careful = 1 + COURAGE.fullPurse * Math.min(1, gold / purse);
	let age = (state.world.step - band.since) / STEPS_PER_SECOND;
	let [leader] = line;
	let depth = leader ? floorOfTile(tileOf(state, leader)) : 0;
	let weary = Math.max(0, (age - COURAGE.tires - DEEPER.tires * depth) / COURAGE.done);
	let hope = band.goal?.kind === "chest" && !band.fleeing ? COURAGE.treasure : 0;
	return Math.min(1, Math.max(0, 1 + hope - wounds * nerves * careful - weary));
}

/** Turns a group around. Their courage tells whether they run or walk out with what they wanted. */
function leave(band: Band): void {
	band.fleeing = true;
	band.goal = null;
	band.trap = null;
	band.taker = null;
}

/** Who takes a treasure: a thief if there is one with room, and otherwise the closest. */
function chooseTaker(state: State, line: readonly Visitor[], tile: number): string | null {
	let able = line.filter((visitor) => roomIn(visitor) > 0 && visitor.held === 0);
	let field = state.paths.to(tile);
	let far = (visitor: Visitor) =>
		(field[tileOf(state, visitor)] ?? 0) - (visitor.class === "thief" ? EXPLORE.stretch : 0);
	let [best] = able.toSorted((a, b) => far(a) - far(b));
	return best?.id ?? null;
}

/** Plays one step of what a group decides together. */
export function playBand(state: State, band: Band): void {
	let number = Number(band.id.slice(1));
	if ((state.world.step + number) % DECIDES_EVERY !== 0) return;
	let line = lineOf(state, band);
	let [leader] = line;
	if (!leader) return;
	let was = band.courage;
	if (was > 0) band.courage = measureCourage(state, band, line);
	if (was > 0 && band.courage === 0) {
		leave(band);
		state.events.push({ type: "fleeing", group: band.id });
	}
	if (band.fleeing) return;
	let before = band.goal;
	band.goal = chooseGoal(state, band, line, leader);
	if (!band.goal) {
		leave(band);
		return;
	}
	let isTreasure = band.goal?.kind === "chest" || band.goal?.kind === "belongings";
	let isSame = before?.tile === band.goal?.tile && before?.about === band.goal?.about;
	let taker = line.find((visitor) => visitor.id === band.taker);
	if (!isTreasure) band.taker = null;
	else if (band.goal && (!isSame || !taker || roomIn(taker) === 0)) {
		band.taker = chooseTaker(state, line, band.goal.tile);
	}
	watchForTraps(state, band, line, leader);
	let isCore = band.goal?.kind === "core";
	let isDone = line.every((visitor) => visitor.sated);
	if (isCore && (isDone || isAtDryCore(state, leader))) leave(band);
}

/** Whether somebody reached a core with nothing in it. */
function isAtDryCore(state: State, leader: Visitor): boolean {
	return state.world.ether === 0 && state.paths.between(tileOf(state, leader), state.core) <= 2;
}

/** Lets an adventurer out, with everything they carry, and remembers them. */
export function escape(state: State, band: Band, visitor: Visitor): void {
	let { world } = state;
	world.adventurers = world.adventurers.filter((one) => one !== visitor);
	band.members = band.members.filter((id) => id !== visitor.id);
	band.escaped += 1;
	band.gold += visitor.gold;
	band.drained += visitor.drained;
	world.tally.escaped += 1;
	world.tally.stolen += visitor.gold;
	world.tally.drained += visitor.drained;
	state.rivals.push({
		name: visitor.name,
		class: visitor.class,
		level: visitor.level,
		kills: visitor.kills,
		escapes: visitor.escapes + 1,
		ready: world.step + steps(RIVALS.rest),
	});
	if (state.rivals.length > RIVALS.remembered) state.rivals.shift();
}

/** Closes the visits of the groups with nobody left inside, and spreads the word of who got out. */
export function endVisits(state: State): void {
	let { world } = state;
	let over = world.groups.filter((band) => band.members.length === 0);
	if (over.length === 0) return;
	world.groups = world.groups.filter((band) => band.members.length > 0);
	for (let band of over) {
		state.word = state.word * WORD.keeps + (band.escaped > 0 ? 1 - WORD.keeps : 0);
		state.mourning *= WORD.keeps;
		state.events.push({
			type: "ended",
			group: band.id,
			escaped: band.escaped,
			killed: band.killed,
			gold: band.gold,
			drained: band.drained,
		});
	}
}
