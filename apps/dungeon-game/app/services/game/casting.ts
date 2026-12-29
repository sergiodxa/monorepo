/**
 * Magic inside the running game: what the spells see of the room, how their hits land, what the growth
 * learns from them, and the zones that equipment leaves where it strikes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "./combat";
import type { Game } from "./engine";
import type { Edge } from "./gods";
import type { GrowthEffects } from "./growth/effects";
import type { StrikeMark } from "./growth/types";
import type { Blow, SpellEvent, SpellWorld } from "./magic/field";
import type { Arms, MagicStats } from "./magic/progress";
import type { SpellElement, SpellId } from "./magic/spells";
import type { Strike } from "./strikes";
import type { Controls, Foe, Gear, Hand, Hero, Progress, Property, Vector } from "./types";

import { callAlly } from "./allies/company";
import { isInHiding } from "./allies/state";
import { BLADE, FIXED_STEP, FOCUS, ILLAPA } from "./balance";
import { directionTo, FACINGS, facingOf } from "./combat";
import { damageOfSpell, WEAPON_DAMAGE } from "./damage";
import { inscribe, plightOf } from "./favors";
import { isSpellClear } from "./floor";
import { isBeaten, isDodging, isHiding } from "./foes/state";
import { reflects, throwBack } from "./foes/traits";
import {
	amountOf,
	bladeOf,
	channelOf,
	heldFocus,
	joinEffects,
	propertiesOnAll,
	propertiesOnSpell,
	rodOf,
} from "./gear";
import { edgeOf, frostOf, jumpsOf, sproutOf, weaveOf } from "./gods";
import { skilledBlow, tell } from "./growing";
import { masteryOf, worthOf } from "./growth/layers";
import { focusOf } from "./items";
import { WIELDED } from "./magic/balance";
import { bestow, stepBoons } from "./magic/boons";
import { comboOf, goOnWith, isBoxing } from "./magic/branches/body/fight";
import { knownSpell, magicStatsOf } from "./magic/progress";
import { SPELLBOOK, statsAt } from "./magic/spells";
import { countCast, followHit, namedHit } from "./named/named";
import { powerWith } from "./named/using";
import { breathe, explode, hurt, showEdge, wearDown } from "./strikes";
import { sendsBack } from "./styles/golems/prism";
import { strikeUnseen, veilHero } from "./veil";
import { effectsOfHit } from "./weapons/effects";
import { strongestOf } from "./weapons/hands";
import { shockedWith } from "./world/conditions";
import { hitDummy } from "./yard";

/**
 * How hard the best weapon in the hands hits, trained as it is, and with what. A staff or a scepter is made
 * to carry magic, so it lends less of itself.
 */
function armsOf(
	{ attributes, gear, growth }: Pick<Progress, "attributes" | "gear" | "growth">,
	{ power }: GrowthEffects,
): Arms {
	let weapon = strongestOf(gear, worthOf(growth, attributes));
	let share = focusOf(weapon) === null ? 1 : WIELDED.rod;
	return {
		power: power * bladeOf(weapon).power * share,
		damage: WEAPON_DAMAGE[weapon?.weapon ?? "fists"],
		isFists: isBoxing(gear),
	};
}

/**
 * What the character's magic is capable of: its power comes from every point ever earned and from what
 * the hands hold for it, and its mana from the points that count for mastery, like the rest of what a level is worth.
 */
export function magicOf(
	progress: Pick<Progress, "attributes" | "gear" | "god" | "growth" | "world">,
	effects: GrowthEffects,
): MagicStats {
	let { attributes, gear, growth } = progress;
	let focus = channelOf(gear);
	let { chant, echo, power } = magicStatsOf(worthOf(growth, attributes).magic, effects);
	let { mana, recovery } = magicStatsOf(masteryOf(growth, attributes).magic, effects);
	return {
		chant,
		echo,
		mana,
		power: power * (1 + focus.power),
		recovery: recovery * (1 + focus.recovery),
		darkness: 1 + focus.darkness,
		allies: { life: 1 + focus.allies, power: 1 + focus.allies },
		arms: armsOf(progress, effects),
		own: focus.own,
		weave: weaveOf(progress),
	};
}

/** What the hands and the ring or the amulet add to a spell, once for each foe a cast reaches. */
function propertiesOf(gear: Gear): Property[] {
	return [
		...propertiesOnSpell(rodOf(gear)),
		...propertiesOnSpell(heldFocus(gear)),
		...propertiesOnAll(gear),
	];
}

/** Lands a spell on a foe. Lightning also reaches everyone in the same water. */
function strike(game: Game, foe: Foe, blow: Blow, note: (event: SpellEvent) => void): boolean {
	if (foe.isDummy === true) {
		hitDummy(game, foe, blow.push);
		return true;
	}
	let { cast, hit, push, spell, stagger } = blow;
	if (reflects(foe, hit.direction) || sendsBack(foe, hit.direction)) {
		throwBack(game, foe);
		return false;
	}
	let { element } = SPELLBOOK[spell];
	let isGear = blow.isGear === true;
	let skill = isGear
		? { isCritical: false, power: 1 }
		: skilledBlow(game, foe, { with: "spell", isFinisher: false });
	let isRune = element === "runes" && !isGear;
	let plight = plightOf(game, foe);
	let edge = isGear
		? NO_EDGE
		: edgeOf(game.progress, game.hero, foe, { ...plight, isRuned: plight.isRuned && !isRune });
	let isHolding = blow.bite === 0;
	let unseen = isGear || isHolding ? null : strikeUnseen(game, foe, cast);
	let marks: StrikeMark[] = [];
	if (edge.isSwift) marks.push("swift");
	if (blow.isWoven === true) marks.push("woven");
	let isSprouting = !isGear && game.hero.sprouting === spell;
	if (isSprouting) marks.push("sprouted");
	let sprout = isSprouting ? sproutOf(game.progress) : { power: 1, bite: 0 };
	let woven = blow.isWoven === true ? (weaveOf(game.progress)?.power ?? 1) : 1;
	let about = {
		bite: isHolding ? 0 : blow.bite * woven + edge.bite + sprout.bite + (unseen?.bite ?? 0),
		harm: isGear ? ("returned" as const) : ("spell" as const),
		isCritical: skill.isCritical,
		marks,
		...(isGear ? {} : { spell }),
		...(cast === undefined ? {} : { cast }),
	};
	let landing: Hit = {
		damage: damageOfSpell(spell),
		...hit,
		power:
			hit.power * comboOf(game, spell) * skill.power * edge.power * sprout.power +
			(unseen?.power ?? 0),
	};
	if (element === "ice" && !isGear) {
		let slow = Math.max(hit.effects?.slow ?? 0, frostOf(game.progress));
		if (slow > 0) landing.effects = { ...hit.effects, slow };
	}
	let named = isGear
		? null
		: namedHit(game, foe, {
				harm: "spell",
				spell,
				damage: landing.damage,
				direction: hit.direction,
			});
	if (named !== null) {
		landing.power *= named.power;
		landing.effects = joinEffects(landing.effects ?? hit.effects, named.effects);
	}
	let others = element === "lightning" ? shockedWith(game.room, foe, game.room.foes) : [];
	let from = { x: foe.x, y: foe.y };
	let land = landingWith(game, blow.given, Math.max(stagger, unseen?.stun ?? 0));
	let landed = land(foe, landing, { ...about, push });
	if (!landed) return false;
	goOnWith(game, spell);
	if (unseen?.bursts === true) explode(game, foe, { power: unseen.power }, about);
	if (!isHolding) showEdge(game, foe, edge);
	if (isRune) inscribe(game, foe);
	if (isSprouting) game.emit("sprouted", foe);
	for (let other of others) land(other, landing, about);
	if (named !== null && isFirstTouch(blow.given, foe)) {
		let next = followHit(game, foe, named, {
			damage: landing.damage,
			direction: hit.direction,
			power: landing.power,
			about,
		});
		if (next !== null)
			leapTo(game, { from, power: landing.power * named.leaps, to: next }, { cast, spell }, note);
	}
	if (!isGear && canLeap(element, blow)) {
		leap(game, { from, hit: landing, land, struck: [foe, ...others] }, { ...about, spell }, note);
	}
	return true;
}

/** The foes each cast has already given what the pieces with a name do, by the list it keeps of the ones it reached. */
const TOUCHED = new WeakMap<Set<number>, WeakSet<Foe>>();

/** Whether a cast gets to a foe for the first time, which is the one that counts for what follows a hit. */
function isFirstTouch(given: Set<number> | undefined, foe: Foe): boolean {
	if (given === undefined) return false;
	let touched = TOUCHED.get(given) ?? new WeakSet<Foe>();
	TOUCHED.set(given, touched);
	if (touched.has(foe)) return false;
	touched.add(foe);
	return true;
}

/** Sends the share of a spell that leaps from its foe to another one, as lightning. */
function leapTo(
	game: Game,
	{ from, power, to }: { from: Vector; power: number; to: Foe },
	{ cast, spell }: { cast: number | undefined; spell: SpellId },
	note: (event: SpellEvent) => void,
): void {
	note({ kind: "bolt", spell, ...from, to: { x: to.x, y: to.y } });
	let hit = { damage: "lightning" as const, direction: directionTo(from, to), power };
	hurt(game, to, hit, 0, { harm: "spell", spell, ...(cast === undefined ? {} : { cast }) });
}

/** Lands a part of a spell on a foe, and answers whether it got past its shield. */
export type Landing = (foe: Foe, hit: Hit, about: Strike) => boolean;

/**
 * Lands the hits of a cast or of the ally it called, each with what the gear adds the first time it gets to its foe. What a
 * weapon left on the floor has nobody to give to, so it lands as it is.
 */
export function landingWith(game: Game, given: Set<number> | undefined, stagger: number): Landing {
	let properties = given === undefined ? [] : propertiesOf(game.progress.gear);
	let added = effectsOfHit({}, properties);
	return (foe, hit, about) => {
		let isFirst = properties.length > 0 && given?.has(foe.id) === false;
		if (!isFirst) return hurt(game, foe, hit, stagger, about);
		let landed = hurt(
			game,
			foe,
			{ ...hit, effects: joinEffects(hit.effects, added) },
			stagger,
			about,
		);
		if (!landed) return false;
		given?.add(foe.id);
		breathe(game, amountOf(properties, "stamina"));
		enchant(game, foe, { power: hit.power, properties });
		let blast = amountOf(properties, "explode");
		if (blast > 0)
			explode(game, foe, { damage: hit.damage, power: hit.power * Math.min(1, blast) }, about);
		return true;
	};
}

/** What lands without the favor of any god. */
const NO_EDGE: Readonly<Edge> = {
	power: 1,
	bite: 0,
	isSwift: false,
	isChilled: false,
	isDoomed: false,
	isHunted: false,
	isRuned: false,
	isTricked: false,
	isDrenched: false,
};

/** The lightning that already reaches many foes by itself, which Illapa leaves as it is. */
const JUMPERS: ReadonlySet<SpellId> = new Set<SpellId>(["chain-lightning", "storm"]);

/** The casts of an echo that have already jumped, by the list each keeps of the foes it reached. */
const ECHOED = new WeakSet<Set<number>>();

/**
 * Whether a blow can jump with the favor of Illapa: any of lightning that does not reach many by itself, and
 * the first one of each echo, which goes on through everybody and comes back off the walls.
 */
function canLeap(element: SpellElement, { given, spell }: Blow): boolean {
	if (element === "lightning") return !JUMPERS.has(spell);
	if (spell !== "echo-wave" || given === undefined || ECHOED.has(given)) return false;
	ECHOED.add(given);
	return true;
}

/** Illapa's blessing: thunder jumps from the foe it strikes to the nearest ones, one after another. */
function leap(
	game: Game,
	{ from: first, hit, land, struck }: { from: Vector; hit: Hit; land: Landing; struck: Foe[] },
	{ spell, ...about }: Strike & { bite: number; spell: SpellId },
	note: (event: SpellEvent) => void,
): void {
	let returns = powerWith(game.progress.gear, "returns") ?? 0;
	let jumps = jumpsOf(game.progress);
	let count = Math.max(jumps.count, returns > 0 ? 1 : 0);
	let kept = Math.max(jumps.kept, returns);
	let from = first;
	let leapOn = (next: Foe) => {
		let to = { x: next.x, y: next.y };
		note({ kind: "bolt", spell, ...from, to });
		land(
			next,
			{ ...hit, power: hit.power * kept, direction: directionTo(from, to) },
			{ ...about, spell, bite: about.bite * kept, marks: ["jump"] },
		);
		from = to;
	};
	let last: Foe | null = null;
	for (let jump = 0; jump < count; jump++) {
		let distanceTo = ({ x, y }: Vector) => Math.hypot(x - from.x, y - from.y);
		let [next] = game.room.foes
			.filter((foe) => !struck.includes(foe) && !isBeaten(foe) && !isDodging(foe) && !isHiding(foe))
			.filter((foe) => distanceTo(foe) <= ILLAPA.reach && isSpellClear(game.room, from, foe))
			.sort((a, b) => distanceTo(a) - distanceTo(b));
		if (next === undefined) break;
		struck.push(next);
		last = next;
		leapOn(next);
	}
	let [origin] = struck;
	if (returns > 0 && last !== null && origin !== undefined && !isBeaten(origin)) leapOn(origin);
}

/** Whether a spell can treat a wound here: once on each floor of a trip, however often it is visited. */
export function canMend({ floor, place, trip }: Pick<Game, "floor" | "place" | "trip">): boolean {
	return place === "floor" && !trip.healed.includes(floor);
}

/**
 * Treats some wounds of the character and answers how many. The floor remembers it only when there was
 * one to treat, and the trip keeps it through a save.
 */
export function mend(game: Game, most: number): number {
	let { floor, hero, trip } = game;
	let treated = Math.min(most, hero.wounds);
	if (treated === 0 || !canMend(game)) return 0;
	hero.wounds -= treated;
	game.trip = { ...trip, healed: [...trip.healed, floor] };
	return treated;
}

/** Spends on an earth spell what a blocked hit left waiting for it. */
function sprout(hero: Hero, spell: SpellId): void {
	if (damageOfSpell(spell) !== "earth") return;
	hero.sprouting = (hero.rooted ?? 0) > 0 ? spell : null;
	hero.rooted = 0;
}

/** What the spells of a game see and touch. It follows the character from room to room. */
export function createSpellWorld(
	game: Game,
	{ note, random }: { note: (event: SpellEvent) => void; random: () => number },
): SpellWorld {
	return {
		get room() {
			return game.room;
		},
		get hero() {
			return game.hero;
		},
		get travelers() {
			let standing = game.allies.filter(
				(ally) => ally.life > 0 && ally.action.kind !== "rise" && !isInHiding(ally),
			);
			return [...standing, ...game.arrows, ...game.darts];
		},
		place({ x, y }, safe) {
			let { hero } = game;
			Object.assign(hero, { x, y, safe: Math.max(hero.safe, safe) });
		},
		random,
		get threads() {
			return powerWith(game.progress.gear, "threads") ?? 0;
		},
		get returns() {
			return powerWith(game.progress.gear, "returns") ?? 0;
		},
		strike: (foe, blow) => strike(game, foe, blow, note),
		refresh(stamina) {
			game.hero.stamina = Math.min(game.effects.stamina, game.hero.stamina + stamina);
		},
		mend: (most) => mend(game, most),
		call: (ally, at, { isWoven = false, spell }) =>
			callAlly(game, ally, at, {
				isWoven,
				level: knownSpell(game.progress.magic, spell)?.level ?? 1,
			}),
		canCall: (ally) => ally !== "raised" || game.lastBeaten !== null,
		veil: (cast) => veilHero(game, cast),
		bestow({ effects, isWoven = false, length, spell, uses }) {
			let level = knownSpell(game.progress.magic, spell)?.level ?? 1;
			let gain = statsAt(spell, level).power - 1;
			let woven = isWoven ? (weaveOf(game.progress)?.power ?? 1) : 1;
			bestow(game.hero, { spell, effects, length, uses, power: 1 + gain * woven });
		},
		learn: (amount) => game.train("magic", amount),
		emit(event) {
			note(event);
			if (event.kind === "cast") sprout(game.hero, event.spell);
			if (event.kind === "cast") countCast(game, event);
			if (event.kind !== "cast" || game.practice !== null) return;
			let object = heldFocus(game.progress.gear);
			if (object !== null) {
				let hand: Hand = game.progress.gear.left === object ? "left" : "right";
				let worn = FOCUS.wear * BLADE[object.material].wear * game.effects.weaponWear;
				wearDown(game, hand, worn);
			}
			tell(game, { kind: "cast", isBasic: SPELLBOOK[event.spell].rank === "basic" });
		},
	};
}

/** Runs the magic for a step, after the character has moved, so a weapon wins over a spell pressed with it. */
export function stepMagic(
	game: Game,
	world: SpellWorld,
	{ cancel = false, move, spells = [] }: Controls,
): void {
	let { aim, hero, magic, magicStats, progress } = game;
	stepBoons(hero, FIXED_STEP);
	let isMoving = move.x !== 0 || move.y !== 0;
	let before = magic.direction;
	let pointing = {
		cancel,
		move,
		stick: aim.stick,
		front: isMoving ? move : FACINGS[hero.facing],
	};
	let casting = magic.orders.step(game, { ...pointing, spells }, FIXED_STEP);
	magic.step(
		world,
		{
			...pointing,
			spells: casting,
			free: hero.action.kind === "free" && hero.guard === null,
		},
		{ god: progress.god, stats: magicStats, seconds: FIXED_STEP },
	);
	if (magic.direction !== before) {
		hero.facing = facingOf(magic.direction);
		aim.spend();
	} else if (magic.aimed?.isChosen === true) hero.facing = facingOf(magic.aimed.direction);
	if (cancel) aim.spend();
}

/** What the properties of a hit do with magic: mana back, and a zone on the floor under the foe. */
export function enchant(
	{ magic }: Game,
	foe: Foe,
	{ power, properties }: { power: number; properties: ReadonlyArray<Property> },
): void {
	magic.restore(amountOf(properties, "mana"));
	let seconds = amountOf(properties, "area");
	if (seconds <= 0) return;
	let has = (effect: Property["effect"]) => amountOf(properties, effect) > 0;
	let kind = has("stun") ? ("charge" as const) : ("fire" as const);
	magic.field.scorch(foe, { kind: has("slow") ? "ice" : kind, power, seconds });
}
