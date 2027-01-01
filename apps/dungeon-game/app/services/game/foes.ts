/**
 * How foes fight, step by step: one notices the character, hunts them in the way of its species, signals
 * its attack, carries it out and rests. All spend stamina, and one that runs out stands still long
 * enough to be hit. A boss also changes how it fights as it loses its life.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "./engine";
import type { Arrow, ArrowLook, Foe, FoeAction, Vector } from "./types";

import { strikeAlly } from "./allies/hits";
import { chooseQuarry, isAlly, isNoticed, isOpenToHits, quarryOf } from "./allies/state";
import { flyTurned, turnAside } from "./allies/winds";
import { FOE_STAMINA } from "./balance";
import { directionTo, facingOf, FACINGS } from "./combat";
import { slam } from "./favors";
import { isClear, isInSight, isWall, sizeOf, TILE } from "./floor";
import { styleOf } from "./foes/adventurer";
import { hasBar, isBoss } from "./foes/bosses";
import { calm, runAway } from "./foes/fear";
import { backAway, grope, hunt } from "./foes/manners";
import { stepMarks } from "./foes/marks";
import { mindOf } from "./foes/mind";
import { holdAttack } from "./foes/patience";
import { act, begin, ROAR, stepAct, stepRun, stepWindup } from "./foes/perform";
import { stepRites } from "./foes/rites";
import {
	bulkOf,
	hasShield,
	isCrowded,
	isLost,
	isTired,
	movesOf,
	openingOf,
	statsOf,
	turningPointOf,
} from "./foes/state";
import { soften, standStill } from "./foes/stone";
import { canStray, comeRound, land, pickRival } from "./foes/stray";
import { hasteOf, quench } from "./foes/traits";
import { isSentry } from "./growing";
import { THEFT } from "./growth/balance";
import { heedOf, live } from "./life/living";
import { VEIL } from "./magic/branches/illusion/balance";
import { drawShot } from "./magic/branches/metal/shots";
import { holdBack, landSent, meetShields } from "./magic/branches/protection/fight";
import { TRAITS } from "./mounts/balance";
import { riddenBy } from "./mounts/riding";
import { move } from "./movement";
import { foreseen, foreseenShot } from "./named/mythic-shields";
import { craftOf } from "./styles/crafts";
import { touchAt, touchDetail } from "./styles/detail";
import { isHead } from "./tiamat/kinds";
import { isVeiled } from "./veil";
import { flyShot } from "./weapons/bow";
import { paceOf } from "./weapons/effects";
import { noiseOf } from "./weapons/noise";

export {
	barOf,
	biteOf,
	isAwake,
	isBeaten,
	isDodging,
	isGuarding,
	isHiding,
	isTired,
	phaseOf,
	signalOf,
	statsOf,
	toughnessOf,
} from "./foes/state";

/**
 * How close two foes can stand, how close an arrow has to pass to hit the character, and how close to the
 * character a boss stays, which would cover them whole.
 */
const SPACE = { foes: 17, arrow: 9, boss: 21 } as const;

/** The shots that are made of an element, which count as spells; the rest are things somebody throws or spits. */
const SPELL_SHOTS: ReadonlySet<ArrowLook> = new Set<ArrowLook>([
	"fire",
	"ice",
	"bolt",
	"wind",
	"ray",
	"water",
	"wave",
	"energy",
	"gloom",
	"ghost-flame",
]);

/** What is left of the armor of one whose style carries no shield. */
const LIGHTER = 0.8;

/** How fast a boss moves off the character. */
const CLEARS = 60;

/** How close the character has to pass to one that waits hidden. */
const AMBUSH = 52;

/** What opens a boss: what its armor stops then, and how long it stands other stuns after one. */
const OPENING = { protection: 0.3, steady: 5, from: 1, rest: 1.4 } as const;

/** How a boss's armor lasts: the share of each loss it takes, and what it mends every second. */
const PLATES = { loss: 0.45, mends: 0.05 } as const;

/**
 * Whether an idle foe notices the character or an ally of theirs; anybody else with them keeps quiet. Only the
 * character is heard, further when they make more noise, and only they are looked for by whoever guards a
 * prize. One nobody sees is still heard.
 */
function notices(game: Game, foe: Foe): boolean {
	let { allies, hero } = game;
	if (isLost(foe)) return false;
	if (Math.hypot(hero.x - foe.x, hero.y - foe.y) < noiseOf(game)) return true;
	if (isSentry(game, foe)) return isInView(game, foe);
	let mount = riddenBy(hero);
	let seen = mount === null ? 1 : TRAITS[mount.kind].seen;
	if (!isVeiled(hero) && sees(game, foe, hero, seen)) return true;
	return allies.some((ally) => ally.mate === null && isNoticed(ally) && sees(game, foe, ally));
}

/**
 * Whether a foe sees somebody: near enough for the heed it pays, anywhere but behind it, with nothing between. Whoever
 * shines is `seen` from so many times as far.
 */
function sees({ room }: Game, foe: Foe, one: Vector, seen = 1): boolean {
	let sight = statsOf(foe.species).sight * heedOf(foe) * seen;
	if (Math.hypot(one.x - foe.x, one.y - foe.y) > sight) return false;
	let way = directionTo(foe, one);
	let front = FACINGS[foe.facing];
	return way.x * front.x + way.y * front.y > -0.3 && isInSight(room, foe, one);
}

/** Whether the character is in the light a sentry throws ahead, with nothing between; one nobody sees, only from closer. */
function isInView({ hero, room }: Game, foe: Foe): boolean {
	let toHero = directionTo(foe, hero);
	let front = FACINGS[foe.facing];
	let isAhead = toHero.x * front.x + toHero.y * front.y > THEFT.front;
	let isNear =
		Math.hypot(hero.x - foe.x, hero.y - foe.y) < THEFT.sight * (isVeiled(hero) ? VEIL.sentry : 1);
	return isAhead && isNear && isInSight(room, foe, hero);
}

/** Keeps foes from standing on top of each other; one fixed to the floor stays where it is. */
function separate(game: Game, foe: Foe): void {
	if (statsOf(foe.species).speed === 0 || mindOf(foe).hidden) return;
	for (let other of game.room.foes) {
		if (other === foe || mindOf(other).hidden) continue;
		let distance = Math.hypot(foe.x - other.x, foe.y - other.y);
		let apart = Math.max(SPACE.foes, bulkOf(foe), bulkOf(other));
		if (distance >= apart) continue;
		let away = directionTo(other, foe);
		let share = (apart - distance) / 4;
		move(game.room, foe, { x: away.x * share, y: away.y * share }, { foe: true });
	}
}

/**
 * Moves a boss that has ended on top of the character aside, little by little, so both can be seen: away from
 * them, or along the wall it has at its back.
 */
function standClear(game: Game, foe: Foe, seconds: number): void {
	let { hero, room } = game;
	let isAttacking = foe.action.kind === "charge" || foe.action.kind === "act";
	let distance = Math.hypot(foe.x - hero.x, foe.y - hero.y);
	let apart = Math.max(SPACE.boss, bulkOf(foe));
	if (isAttacking || mindOf(foe).hidden || distance >= apart) return;
	let away = directionTo(hero, foe);
	let far = Math.min(apart - distance, CLEARS * seconds);
	let { x, y } = foe;
	move(room, foe, { x: away.x * far, y: away.y * far }, { foe: true });
	let left = far - Math.hypot(foe.x - x, foe.y - y);
	if (left < far / 10) return;
	let middle = (sizeOf(room).columns * TILE) / 2;
	let side = Math.sign(away.x) || (x > middle ? -1 : 1);
	move(room, foe, { x: side * left, y: 0 }, { foe: true });
}

/** Turns a foe toward the character; a slow one takes a moment, which is the way around it. */
function face(foe: Foe, toHero: ReturnType<typeof directionTo>, seconds: number): void {
	let facing = facingOf(toHero);
	foe.turning = facing === foe.facing ? 0 : foe.turning + seconds;
	let { turn } = statsOf(foe.species);
	if (turn !== undefined && foe.turning < (hasShield(foe) ? turn.shielded : turn.bare)) return;
	foe.facing = facing;
	foe.turning = 0;
}

/**
 * Comes out of hiding with its attack already on its way, once the character passes close enough. One whose attack
 * is a dive stays out of sight until the mark on the floor says where it comes out.
 */
function lurk(game: Game, foe: Foe): void {
	let quarry = chooseQuarry(game, foe, quarryOf(game, foe));
	let distance = Math.hypot(quarry.x - foe.x, quarry.y - foe.y);
	if (isLost(foe) || distance > AMBUSH || !isClear(game.room, foe, quarry)) return;
	if (isCrowded(game, foe)) return;
	let first = movesOf(game, foe)[0]!;
	let isDive = first.kind === "dive";
	mindOf(foe).hidden = isDive;
	mindOf(foe).quarry = isAlly(quarry) ? quarry : null;
	foe.facing = facingOf(directionTo(foe, quarry));
	begin(game, foe, first);
	if (isDive) foe.action.time = first.windup;
	else game.emit("emerged", foe);
	game.alert();
}

/** The stamina of the cheapest attack a foe has, below which it is tired. */
function leastCost(game: Game, foe: Foe): number {
	return Math.min(...movesOf(game, foe).map(({ cost }) => cost));
}

/** Rests, longer when its stamina ran out: until enough of it is back for more than one attack. */
function rest(game: Game, foe: Foe, action: FoeAction & { kind: "rest" }, seconds: number): void {
	if (statsOf(foe.species).backs === true && !isTired(foe)) backAway(game, foe, seconds);
	if (foe.stamina < leastCost(game, foe)) action.length = Infinity;
	let recovered = action.length === Infinity && foe.stamina >= FOE_STAMINA.ready;
	if (recovered || action.time >= action.length) foe.action = { kind: "hunt", time: 0 };
}

/** The phase a boss is due by the life it has left: a bar changes once, and each wound of the last one does. */
function phaseDue(foe: Foe): number {
	let mind = mindOf(foe);
	if (isHead(foe.species)) return mind.phase;
	if (hasBar(foe.species)) return foe.life <= turningPointOf(foe) ? mind.second : mind.phase;
	let { life, phases } = statsOf(foe.species);
	let last = (phases?.length ?? 1) - 1;
	return Math.max(mind.phase, Math.min(last, life - Math.ceil(foe.life)));
}

/** Begins the next phase of a boss: its armor whole again, tireless for a moment, and out of harm. */
function turnPhase(game: Game, foe: Foe): void {
	let mind = mindOf(foe);
	mind.phase = phaseDue(foe);
	mind.turning = true;
	mind.hidden = false;
	mind.guarding = false;
	mind.marks = [];
	mind.cooldowns.clear();
	mind.steady = 0;
	foe.stamina = 100;
	foe.armor.condition = 1;
	foe.facing = facingOf(directionTo(foe, quarryOf(game, foe)));
	act(foe, "roar", ROAR.time);
	game.emit("roared", foe);
}

/** Whether a boss is open right now: stunned, out of breath, or down after a dive. */
function isOpen(foe: Foe): boolean {
	let { action } = foe;
	if (action.kind === "stagger") return action.length >= OPENING.from;
	return action.kind === "rest" && action.length >= OPENING.rest;
}

/**
 * What a boss makes of the hits since the last step. Enough of them start its next phase, a hit its armor
 * stopped moves nothing, and one stun is not followed by another right away.
 */
function withstand(game: Game, foe: Foe, seconds: number): void {
	let mind = mindOf(foe);
	mind.steady = Math.max(0, mind.steady - seconds);
	if (mind.beaten) {
		foe.life = 1;
		foe.burning = 0;
		foe.action = { kind: "yield", time: mind.doing?.kind === "yield" ? mind.doing.time : 0 };
		return;
	}
	if (phaseDue(foe) > mind.phase) turnPhase(game, foe);
	else if (foe.action.kind === "stagger" && foe.action !== mind.doing && mind.doing !== null) {
		let wasOpen = mind.doing.kind === "stagger";
		let isStun = foe.action.length >= OPENING.from && mind.steady === 0 && !mind.turning;
		if (isStun) mind.steady = foe.action.length + OPENING.steady;
		else if (!wasOpen) foe.action = mind.doing;
	}
	let lost = mind.condition - foe.armor.condition;
	if (lost > 0 && !isOpen(foe)) foe.armor.condition = mind.condition - lost * PLATES.loss;
	foe.armor.condition = Math.min(1, foe.armor.condition + PLATES.mends * seconds);
}

/** Sets what a boss's armor stops until the next step: everything while it changes, little while open. */
function brace(foe: Foe): void {
	let mind = mindOf(foe);
	if (mind.turning && foe.action.kind !== "act") mind.turning = false;
	if (mind.turning) foe.armor.condition = 1;
	let share = isOpen(foe) ? OPENING.protection : 1;
	foe.armor.protection = mind.turning ? Number.MAX_VALUE : mind.protection * share;
}

/** Runs down everything in a foe's mind that fades with time. */
function fade(foe: Foe, seconds: number): void {
	let mind = mindOf(foe);
	mind.roused = Math.max(0, mind.roused - seconds);
	mind.lost = Math.max(0, mind.lost - seconds);
	mind.gilded = Math.max(0, mind.gilded - seconds);
	mind.dancing = Math.max(0, mind.dancing - seconds);
	mind.frozen = Math.max(0, mind.frozen - seconds);
	mind.bound = Math.max(0, mind.bound - seconds);
	comeRound(foe, seconds);
	calm(foe, seconds);
	for (let [move, left] of mind.cooldowns) mind.cooldowns.set(move, Math.max(0, left - seconds));
	if (foe.action.kind !== "stagger") return;
	mind.guarding = false;
	mind.hidden = false;
	mind.marks = mind.marks.filter((mark) => !mark.tied);
}

/** Advances what a foe is doing by a step. */
function stepAction(game: Game, foe: Foe, seconds: number): void {
	let { action } = foe;
	switch (action.kind) {
		case "idle":
			if (mindOf(foe).hidden) lurk(game, foe);
			else if (notices(game, foe)) game.alert();
			else live(game, foe, seconds);
			break;
		case "hunt": {
			if (mindOf(foe).hidden) {
				lurk(game, foe);
				break;
			}
			if (isLost(foe) && !isBoss(foe.species)) {
				grope(game, foe, { time: action.time, seconds });
				break;
			}
			let quarry = quarryOf(game, foe);
			let toHero = directionTo(foe, quarry);
			let distance = Math.hypot(quarry.x - foe.x, quarry.y - foe.y);
			face(foe, toHero, seconds);
			hunt(game, foe, { distance, toHero, time: action.time, seconds }, foe.turning === 0);
			break;
		}
		case "windup":
			stepWindup(game, foe, action);
			break;
		case "charge":
			stepRun(game, foe, action, seconds);
			break;
		case "act":
			if (action.move !== "roar") stepAct(game, foe, action, seconds);
			else if (action.time >= action.length) {
				mindOf(foe).turning = false;
				let opening = openingOf(game, foe);
				if (opening === null) foe.action = { kind: "hunt", time: 0 };
				else begin(game, foe, opening);
			}
			break;
		case "rest":
			rest(game, foe, action, seconds);
			break;
		case "stagger": {
			let fading = Math.max(0, 1 - action.time / 0.16);
			let by = { x: action.push.x * fading * seconds, y: action.push.y * fading * seconds };
			let isStopped = move(game.room, foe, by, { foe: true });
			if (isStopped && slam(game, foe, fading)) break;
			if (action.time >= action.length) foe.action = { kind: "hunt", time: 0 };
			break;
		}
	}
}

/** Leaves the one who went before with what their style carries: without a shield, their armor is lighter too. */
function equip({ progress }: Game, foe: Foe): void {
	if (foe.shield === null || styleOf(progress.god).shield) return;
	foe.shield = null;
	mindOf(foe).protection *= LIGHTER;
}

/**
 * Chooses whom a foe goes for, between its attacks: one that has begun ends on whom it was for. A decoy
 * practises its spell with each one it draws.
 */
function pickQuarry(game: Game, foe: Foe): void {
	let mind = mindOf(foe);
	if (mind.confused !== null) {
		pickRival(game, foe);
		return;
	}
	if (game.allies.length === 0) {
		mind.quarry = null;
		return;
	}
	if (foe.action.kind !== "hunt" && foe.action.kind !== "rest") return;
	let quarry = chooseQuarry(game, foe, quarryOf(game, foe));
	mind.quarry = isAlly(quarry) ? quarry : null;
	if (
		!isAlly(quarry) ||
		quarry.mate !== null ||
		quarry.form.isStill !== true ||
		quarry.met.has(foe)
	)
		return;
	quarry.met.add(foe);
	game.magic.practise(quarry.form.spell);
}

/**
 * Has a foe that goes for a character nobody sees lose them, as inside a mist. One that has noticed nobody
 * goes on listening.
 */
function loseSight({ hero }: Game, foe: Foe): void {
	let mind = mindOf(foe);
	if (!isVeiled(hero) || mind.quarry !== null || mind.confused !== null) return;
	if (foe.action.kind !== "idle" || mind.hidden) mind.lost = Math.max(mind.lost, VEIL.loses);
}

/** Advances one foe by a step, of which a slowed one lives through a part. */
export function stepFoe(game: Game, foe: Foe, step: number): void {
	let seconds = holdAttack(game, foe, step)
		? 0
		: step * paceOf(foe) * hasteOf(foe) * foreseen(game, foe);
	let isGreat = isBoss(foe.species);
	if (foe.species === "forerunner") equip(game, foe);
	if (isGreat) withstand(game, foe, seconds);
	fade(foe, seconds);
	soften(foe, step);
	let { action } = foe;
	action.time += seconds;
	let isBusy = action.kind === "windup" || action.kind === "charge" || action.kind === "act";
	if (!isBusy) foe.stamina = Math.min(100, foe.stamina + FOE_STAMINA.perSecond * seconds);
	pickQuarry(game, foe);
	loseSight(game, foe);
	let from = { x: foe.x, y: foe.y };
	if (!standStill(foe) && !runAway(game, foe, seconds)) {
		if (craftOf(foe.species)?.step?.(game, foe, seconds) !== true) stepAction(game, foe, seconds);
		stepRites(game, foe, seconds);
	}
	if (foe.action.kind !== "yield") separate(game, foe);
	if (mindOf(foe).bound > 0) Object.assign(foe, from);
	holdBack(game, foe, from, seconds);
	if (isGreat && foe.action.kind !== "yield") standClear(game, foe, seconds);
	stepMarks(game, foe, seconds);
	if (!isGreat) return;
	brace(foe);
	let mind = mindOf(foe);
	mind.life = foe.life;
	mind.condition = foe.armor.condition;
	mind.doing = foe.action;
}

/**
 * Decides whether a foe without life left stays in the room. The one who went before yields: they put
 * their weapon down and stay, and nothing wounds them any more.
 */
export function endFoe(game: Game, foe: Foe): boolean {
	if (foe.species !== "forerunner") return false;
	let mind = mindOf(foe);
	foe.life = 1;
	foe.burning = 0;
	foe.action = { kind: "yield", time: 0 };
	if (mind.beaten) return true;
	mind.beaten = true;
	mind.marks = [];
	mind.doing = foe.action;
	game.emit("yielded", foe, { species: foe.species });
	return true;
}

/** Lands an arrow of a foe on the ally it touches, answering whether there was one to stop it. */
function landOnAlly(game: Game, { by, power, x, y }: Arrow, direction: Vector): boolean {
	let ally = game.allies.find(
		(one) => isOpenToHits(one) && Math.hypot(one.x - x, one.y - 4 - y) < SPACE.arrow,
	);
	return (
		ally !== undefined &&
		strikeAlly(game, ally, { power, direction, ...(by === undefined ? {} : { by }) })
	);
}

/** Lands an arrow shot by a deceived foe on another one it touches, answering whether there was one to stop it. */
function landAstray(game: Game, arrow: Arrow, direction: Vector): boolean {
	let { by, stray, x, y } = arrow;
	if (stray === undefined) return false;
	let foe = game.room.foes.find(
		(one) =>
			(by?.by !== "foe" || by.id !== one.id) &&
			canStray(game, one) &&
			Math.hypot(one.x - x, one.y - 4 - y) < SPACE.arrow,
	);
	if (foe === undefined) return false;
	land(game, foe, stray, direction);
	return true;
}

/**
 * Moves the arrows, and lands them on the character, on an ally, on a foe when returned, or on a wall. Once the
 * character falls the fight is over, and none is left in the air.
 */
export function stepArrows(game: Game, seconds: number): void {
	let { columns, rows } = sizeOf(game.room);
	let [width, height] = [columns * TILE, rows * TILE];
	let flying = game.arrows.filter((arrow) => {
		if (arrow.shot !== undefined) return flyShot(game, arrow, seconds);
		let from = { x: arrow.x, y: arrow.y };
		let isComing = !arrow.returned && arrow.turned === undefined && arrow.trap !== true;
		let pace = isComing ? foreseenShot(game, arrow) : 1;
		arrow.x += arrow.velocity.x * seconds * pace;
		arrow.y += arrow.velocity.y * seconds * pace;
		let outside = arrow.x < 0 || arrow.y < 0 || arrow.x > width || arrow.y > height;
		if (outside || isWall(game.room, arrow.x, arrow.y)) return false;
		if (!meetShields(game, arrow, from)) return false;
		turnAside(game, arrow);
		if (!drawShot(game, arrow, seconds)) return false;
		if (arrow.turned !== undefined) return flyTurned(game, arrow);

		let direction = directionTo({ x: 0, y: 0 }, arrow.velocity);
		if (arrow.returned) {
			let foe = game.room.foes.find(
				(other) => Math.hypot(other.x - arrow.x, other.y - 4 - arrow.y) < SPACE.arrow + 2,
			);
			if (foe === undefined) return true;
			if (arrow.sent === undefined) game.returnHit(foe, direction);
			else landSent(game, foe, arrow.sent, direction);
			return false;
		}

		if (arrow.trap === true) {
			let foe = game.room.foes.find(
				(other) => Math.hypot(other.x - arrow.x, other.y - 4 - arrow.y) < SPACE.arrow,
			);
			if (foe !== undefined) {
				game.trapFoe(foe, { power: arrow.power, direction });
				return false;
			}
		}

		touchDetail(game, touchAt({ x: arrow.x, y: arrow.y + 4 }, SPACE.arrow, undefined, true));
		if (landAstray(game, arrow, direction)) return false;
		if (arrow.trap !== true && landOnAlly(game, arrow, direction)) return false;
		let { hero } = game;
		if (Math.hypot(hero.x - arrow.x, hero.y - 4 - arrow.y) >= SPACE.arrow) return true;
		let { by, effects = {}, power, strong = false } = arrow;
		let isSpell = by?.by === "foe" && arrow.look !== undefined && SPELL_SHOTS.has(arrow.look);
		let hit = { power, direction, effects, strong, isSpell, ...(by === undefined ? {} : { by }) };
		let result = game.strikeHero(hit);
		let shooter = by?.by === "foe" ? by.id : null;
		quench(
			game,
			game.room.foes.find(({ id }) => id === shooter),
			result,
		);
		if (result === "missed" || result === "dodged") return true;
		if (result !== "parried") return false;
		arrow.velocity = { x: -arrow.velocity.x * 1.4, y: -arrow.velocity.y * 1.4 };
		arrow.returned = true;
		return true;
	});
	game.arrows = game.hero.action.kind === "fallen" ? [] : flying;
}
