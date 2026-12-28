/**
 * What each adventurer does within their group: the warrior opens the way, the thief deals with traps and
 * chests, the cleric heals and brings companions back, and all of them drain the core.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Band, Fallen, Guard, Job, State, Visitor } from "./state";

import { CLASSES, DISARM, DRAIN, EXPLORE, GATHERS, MEND, REVIVE, STEAL } from "./balance";
import { canReach, findFigure, heal, landBlow, levelUp, placeOf, swing } from "./combat";
import { isSameFloor } from "./depth";
import { escape, lineOf, roomIn } from "./groups";
import { face, freeSpot, hasArrived, head, show, tick, walk } from "./movement";
import { isWalkable } from "./paths";
import { isCrowded } from "./spacing";
import { bandOf, centerOf, isGuard, membersOf, steps, tileOf } from "./state";
import { isReady, springTrap } from "./traps";

/** Steps between two decisions of the same adventurer. */
const THINKS_EVERY = 6;

/** Steps from the core within which it can be drained, enough for two groups at once. */
const AT_CORE = 2;

/** How close a monster must be for somebody on their way out to turn and fight it. */
const IN_THE_WAY = 1;

/** The closest monster worth fighting: near on this floor, or in a fight with a companion, whoever began it. */
function findFoe(state: State, visitor: Visitor, band: Band): Guard | null {
	let here = tileOf(state, visitor);
	let around = state.paths.to(here);
	let targets = new Set(membersOf(state, band).map((one) => (one === visitor ? null : one.foe)));
	let found: Guard | null = null;
	let closest = Number.POSITIVE_INFINITY;
	for (let guard of state.world.monsters) {
		let distance = around[tileOf(state, guard)] ?? -1;
		if (distance === -1 || distance >= closest) continue;
		let isAfterUs = guard.intent === "fight" && band.members.includes(guard.foe ?? "");
		let isOnUs = isAfterUs || targets.has(guard.id);
		let limit = isOnUs ? EXPLORE.helps : EXPLORE.notices;
		if (distance > (band.fleeing ? IN_THE_WAY : limit)) continue;
		if ((band.fleeing || !isOnUs) && !isSameFloor(tileOf(state, guard), here)) continue;
		closest = distance;
		found = guard;
	}
	return found;
}

/** The companion a cleric can still bring back, if any is close enough. */
function findFallen(state: State, visitor: Visitor, band: Band): [string, Fallen] | null {
	if (visitor.class !== "cleric" || visitor.rite > 0) return null;
	for (let [anima, fallen] of state.fallen) {
		if (fallen.band !== band || !isWalkable(state.world.tiles[fallen.tile])) continue;
		if (state.paths.between(tileOf(state, visitor), fallen.tile) <= REVIVE.reach)
			return [anima, fallen];
	}
	return null;
}

/** Whether somebody is the thief who deals with the trap ahead; a second one stays with the rest. */
function isTrapHand(state: State, visitor: Visitor, band: Band): boolean {
	return lineOf(state, band).find((one) => one.class === "thief") === visitor;
}

/** What an adventurer has to do for the group now, beyond walking with it. */
function chooseJob(state: State, visitor: Visitor, band: Band): Job | null {
	let fallen = findFallen(state, visitor, band);
	if (fallen) return { kind: "revive", tile: fallen[1].tile, about: fallen[0] };
	if (band.trap !== null) {
		return isTrapHand(state, visitor, band)
			? { kind: "disarm", tile: band.trap, about: null }
			: null;
	}
	if (band.goal === null) return null;
	if (band.taker === visitor.id)
		return { kind: "steal", tile: band.goal.tile, about: band.goal.about };
	let isCore = band.goal.kind === "core" && !visitor.sated;
	let isNear = state.paths.between(tileOf(state, visitor), state.core) <= EXPLORE.core;
	return isCore && isNear ? { kind: "drain", tile: state.core, about: null } : null;
}

/** Gives somebody a job, keeping the work already done on the same one. */
function assign(visitor: Visitor, job: Job | null): void {
	let { job: current } = visitor;
	let isSame =
		current?.kind === job?.kind && current?.tile === job?.tile && current?.about === job?.about;
	if (isSame) return;
	visitor.job = job;
	visitor.worked = 0;
}

/** Whether a group has just come in and is still looking around. */
function isAtDoor(state: State, band: Band): boolean {
	return state.world.step - band.since < steps(GATHERS);
}

/** Sends somebody near a tile. One who already waits there may be a step farther, to leave others room. */
function headLoosely(state: State, visitor: Visitor, tile: number, near: number): void {
	let waits =
		visitor.pose !== "walk" && state.paths.between(tileOf(state, visitor), tile) === near + 1;
	let isClose = visitor.goal === tile && visitor.near === near + 1;
	let isHere = state.paths.between(tileOf(state, visitor), tile) <= near;
	head(visitor, tile, isHere || (waits && isClose) ? near + 1 : near);
}

/**
 * How near its goal the first of a group stops. Treasure is taken by somebody with the job, so whoever
 * only leads there stops one tile sooner and leaves the place beside it free.
 */
const LEADS_WITHIN: Readonly<Record<NonNullable<Band["goal"]>["kind"], number>> = {
	look: 0,
	belongings: 1,
	chest: 2,
	core: 1,
};

/** Walks with the group: the first goes where it wants, waiting for the rest, and the others follow. */
function keepLine(state: State, visitor: Visitor, band: Band): void {
	let line = lineOf(state, band);
	let place = line.indexOf(visitor);
	let [leader] = line;
	if (!leader || isAtDoor(state, band) || band.trap !== null) {
		head(visitor, null);
		return;
	}
	if (place > 0) {
		headLoosely(state, visitor, tileOf(state, leader), Math.min(2, place));
		return;
	}
	let here = state.paths.to(tileOf(state, visitor));
	let isStretched = line.some((one) => (here[tileOf(state, one)] ?? 0) > EXPLORE.stretch);
	if (isStretched || !band.goal) head(visitor, null);
	else head(visitor, band.goal.tile, LEADS_WITHIN[band.goal.kind]);
}

/** Decides what an adventurer does until they think again. */
function think(state: State, visitor: Visitor, band: Band): void {
	let isScared = band.fleeing && band.courage === 0;
	let foe = isScared && visitor.held === 0 ? null : findFoe(state, visitor, band);
	visitor.foe = foe?.id ?? null;
	if (foe) {
		assign(visitor, null);
		visitor.intent = "fight";
		head(visitor, tileOf(state, foe));
		return;
	}
	if (band.fleeing) {
		assign(visitor, null);
		visitor.intent = "flee";
		head(visitor, state.entrance);
		return;
	}
	assign(visitor, isAtDoor(state, band) ? null : chooseJob(state, visitor, band));
	if (visitor.job) {
		visitor.intent = visitor.job.kind;
		let isUnderfoot = visitor.job.about !== null;
		let beside = visitor.job.kind === "drain" ? AT_CORE : 1;
		head(visitor, visitor.job.tile, isUnderfoot ? 0 : beside);
		return;
	}
	visitor.intent = "explore";
	keepLine(state, visitor, band);
}

/** Heals the companion who needs it most, and answers whether the cleric spent the moment on it. */
function mendCompanion(state: State, visitor: Visitor, band: Band): boolean {
	if (visitor.class !== "cleric" || visitor.mend > 0 || visitor.lock > 0) return false;
	let around = state.paths.to(tileOf(state, visitor));
	let share = (one: Visitor) => one.health / one.maxHealth;
	let [worst] = membersOf(state, band)
		.filter((one) => share(one) < MEND.below)
		.filter((one) => isSameFloor(tileOf(state, one), tileOf(state, visitor)))
		.filter((one) => (around[tileOf(state, one)] ?? MEND.reach + 1) <= MEND.reach)
		.toSorted((a, b) => share(a) - share(b));
	if (!worst) return false;
	visitor.mend = steps(MEND.every);
	if (worst !== visitor) face(visitor, worst);
	show(visitor, "work", MEND.shows);
	heal(state, worst, MEND.amount + MEND.level * (visitor.level - 1));
	return true;
}

/** Takes gold from a chest, or picks belongings up whole. */
function takeTreasure(state: State, visitor: Visitor, job: Job): void {
	let { world } = state;
	let taken = 0;
	if (job.about === null) {
		let piece = world.tiles[job.tile]?.piece;
		if (piece?.id !== "chest") return;
		taken = Math.min(piece.gold, roomIn(visitor));
		piece.gold -= taken;
	} else {
		taken = world.belongings.find((left) => left.id === job.about)?.worth ?? 0;
		world.belongings = world.belongings.filter((left) => left.id !== job.about);
	}
	if (taken === 0) return;
	visitor.gold += taken;
	let from = job.about === null ? ("chest" as const) : ("floor" as const);
	state.events.push({ type: "stole", by: visitor.id, gold: taken, from, at: placeOf(visitor) });
}

/** Brings a companion back where they fell, with what they still had on the floor. */
function revive(state: State, visitor: Visitor, anima: string): void {
	let fallen = state.fallen.get(anima);
	if (!fallen) return;
	let { world } = state;
	let { visitor: back, band, left } = fallen;
	state.fallen.delete(anima);
	world.animas = world.animas.filter((one) => one.id !== anima);
	let kept = world.belongings.filter((one) => left.includes(one.id));
	world.belongings = world.belongings.filter((one) => !left.includes(one.id));
	back.gold = kept.find((one) => one.kind === "gold")?.worth ?? 0;
	let at = freeSpot(state, fallen.tile);
	Object.assign(back, {
		...at,
		toX: at.x,
		toY: at.y,
		goal: null,
		foe: null,
		aim: null,
		windup: 0,
		held: 0,
	});
	back.health = Math.max(1, Math.round(back.maxHealth * REVIVE.health));
	show(back, "stand");
	back.lock = 0;
	world.adventurers.push(back);
	band.members.push(back.id);
	band.killed -= 1;
	world.tally.killed -= 1;
	visitor.rite = steps(REVIVE.every);
	state.events.push({ type: "revived", adventurer: back.id, by: visitor.id, at: placeOf(back) });
}

/** The most éter somebody can take from the core in one visit. */
export function thirstOf(visitor: Visitor): number {
	let most = DRAIN.most + DRAIN.level * (visitor.level - 1);
	return Math.round(most * (visitor.class === "mage" ? DRAIN.mage : 1));
}

/** Takes a sip of the core. Whoever is full, or drank the last of it, comes out stronger. */
function drain(state: State, visitor: Visitor): void {
	let { world } = state;
	let ether = Math.min(DRAIN.sip, world.ether, thirstOf(visitor) - visitor.drained);
	if (ether > 0) {
		world.ether -= ether;
		visitor.drained += ether;
		state.events.push({ type: "drained", by: visitor.id, ether, at: placeOf(visitor) });
		if (world.ether === 0) {
			state.starved = true;
			state.events.push({ type: "emptied" });
		}
	}
	if (visitor.drained < thirstOf(visitor) && world.ether > 0) return;
	visitor.sated = true;
	if (visitor.drained > 0) levelUp(state, visitor);
}

/** Seconds a job takes. */
function timeFor(visitor: Visitor, job: Job): number {
	if (job.kind === "disarm") return DISARM.work;
	if (job.kind === "revive") return REVIVE.work;
	if (job.kind === "drain") return DRAIN.every;
	if (job.about !== null) return STEAL.pickUp;
	return visitor.class === "thief" ? STEAL.thief : STEAL.other;
}

/** Works on a job for a step, and finishes it when its time is up. */
function work(state: State, visitor: Visitor, job: Job): void {
	if (job.about === null) face(visitor, centerOf(state, job.tile));
	visitor.worked += 1;
	if (visitor.worked < steps(timeFor(visitor, job))) return;
	visitor.worked = 0;
	if (job.kind === "drain") {
		drain(state, visitor);
		if (visitor.sated) visitor.job = null;
		return;
	}
	visitor.job = null;
	if (job.kind === "steal") takeTreasure(state, visitor, job);
	if (job.kind === "revive" && job.about !== null) revive(state, visitor, job.about);
	if (job.kind !== "disarm" || !isReady(state, job.tile)) return;
	let piece = state.world.tiles[job.tile]?.piece;
	if (!piece) return;
	piece.rearm = steps(DISARM.harmless);
	let at = centerOf(state, job.tile);
	state.events.push({ type: "disarmed", piece: piece.id, at, by: visitor.id });
}

/** Moves an adventurer, and sets off what they step on when they reach a spot. */
function advance(state: State, visitor: Visitor, band: Band): boolean {
	let stats = CLASSES[visitor.class];
	let hurries = band.courage === 0 || visitor.intent === "fight";
	let moved = walk(state, visitor, hurries ? stats.run : stats.walk);
	if (moved && visitor.x === visitor.toX && visitor.y === visitor.toY) springTrap(state, visitor);
	return moved;
}

/** Plays one step of an adventurer. */
export function playVisitor(state: State, visitor: Visitor): void {
	let band = bandOf(state, visitor);
	if (!band) return;
	tick(visitor);
	if (visitor.mend > 0) visitor.mend -= 1;
	if (visitor.rite > 0) visitor.rite -= 1;
	landBlow(state, visitor);
	if ((state.world.step + visitor.seq) % THINKS_EVERY === 0) think(state, visitor, band);
	if (band.courage > 0 && mendCompanion(state, visitor, band)) return;
	if (visitor.lock > 0 && visitor.pose === "work") return;

	let foe = visitor.intent === "fight" ? findFigure(state, visitor.foe) : undefined;
	let moved = false;
	let isWorking = false;
	let inReach = foe !== undefined && isGuard(foe) && canReach(state, visitor, foe);
	if (foe && inReach) {
		moved = isCrowded(state, visitor, foe) && advance(state, visitor, band);
		if (!moved) swing(visitor, foe);
	} else if (visitor.job && hasArrived(state, visitor)) {
		work(state, visitor, visitor.job);
		isWorking = true;
	} else moved = advance(state, visitor, band);
	if (visitor.health <= 0) return;
	if (band.fleeing && visitor.intent === "flee" && isOut(state, visitor)) {
		escape(state, band, visitor);
		return;
	}
	if (visitor.lock > 0) return;
	if (isWorking) show(visitor, "work");
	else show(visitor, moved ? "walk" : "stand");
}

/** Whether somebody stands in the entrance. */
function isOut(state: State, visitor: Visitor): boolean {
	return (
		tileOf(state, visitor) === state.entrance &&
		visitor.x === visitor.toX &&
		visitor.y === visitor.toY
	);
}
