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
import type { Focus } from "./items";
import type { Blow, SpellEvent, SpellWorld } from "./magic/field";
import type { MagicStats } from "./magic/progress";
import type { SpellId } from "./magic/spells";
import type { Strike } from "./strikes";
import type {
	Controls,
	Foe,
	Gear,
	Hand,
	Hero,
	Progress,
	Property,
	Vector,
	WeaponItem,
} from "./types";

import { callAlly } from "./allies/company";
import { BLADE, FIXED_STEP, FOCUS, ILLAPA } from "./balance";
import { directionTo, FACINGS, facingOf } from "./combat";
import { damageOfSpell } from "./damage";
import { isClear } from "./floor";
import { isBeaten, isDodging, isHiding } from "./foes/state";
import { reflects, throwBack } from "./foes/traits";
import {
	amountOf,
	heldFocus,
	joinEffects,
	propertiesOnAll,
	propertiesOnSpell,
	weaponsOf,
} from "./gear";
import { edgeOf, frostOf, jumpsOf, sproutOf, weaveOf } from "./gods";
import { skilledBlow, tell } from "./growing";
import { masteryOf, worthOf } from "./growth/layers";
import { focusOf } from "./items";
import { knownSpell, magicStatsOf } from "./magic/progress";
import { SPELLBOOK } from "./magic/spells";
import { breathe, explode, hurt, showEdge, wearDown } from "./strikes";
import { trophyEdge } from "./trophies";
import { effectsOfHit } from "./weapons/effects";
import { shockedWith } from "./world/conditions";
import { hitDummy } from "./yard";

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
		weave: weaveOf(progress),
	};
}

/**
 * What the hands do for spells together: the strongest thing that strikes, since a second scepter adds
 * nothing, and the object beside it.
 */
function channelOf(gear: Gear): Focus {
	let rod = focusOf(rodOf(gear)) ?? NO_FOCUS;
	let object = focusOf(heldFocus(gear)) ?? NO_FOCUS;
	return {
		power: rod.power + object.power,
		mana: rod.mana + object.mana,
		recovery: rod.recovery + object.recovery,
		darkness: rod.darkness + object.darkness,
		allies: rod.allies + object.allies,
	};
}

/** The strongest thing held that strikes and channels spells, or null. */
function rodOf(gear: Gear): WeaponItem | null {
	let strongest: WeaponItem | null = null;
	for (let item of weaponsOf(gear)) {
		let { power } = focusOf(item) ?? NO_FOCUS;
		if (power > (focusOf(strongest)?.power ?? 0)) strongest = item;
	}
	return strongest;
}

/** What the hands and the ring or the amulet add to a spell, once for each foe a cast reaches. */
function propertiesOf(gear: Gear): Property[] {
	return [
		...propertiesOnSpell(rodOf(gear)),
		...propertiesOnSpell(heldFocus(gear)),
		...propertiesOnAll(gear),
	];
}

/** Hands with nothing made for spells. */
const NO_FOCUS: Readonly<Focus> = { power: 0, mana: 0, recovery: 0, darkness: 0, allies: 0 };

/** Lands a spell on a foe. Lightning also reaches everyone in the same water. */
function strike(game: Game, foe: Foe, blow: Blow, note: (event: SpellEvent) => void): boolean {
	if (foe.isDummy === true) {
		hitDummy(game, foe, blow.push);
		return true;
	}
	let { cast, hit, push, spell, stagger } = blow;
	if (reflects(foe, hit.direction)) {
		throwBack(game, foe);
		return false;
	}
	let { element } = SPELLBOOK[spell];
	let isGear = blow.isGear === true;
	let skill = isGear
		? { isCritical: false, power: 1 }
		: skilledBlow(game, foe, { with: "spell", isFinisher: false });
	let edge = isGear ? NO_EDGE : edgeOf(game.progress, game.hero, foe);
	let isHolding = blow.bite === 0;
	let marks: StrikeMark[] = [];
	if (edge.isSwift) marks.push("swift");
	if (blow.isWoven === true) marks.push("woven");
	let isSprouting = !isGear && game.hero.sprouting === spell;
	if (isSprouting) marks.push("sprouted");
	let sprout = isSprouting ? sproutOf(game.progress) : { power: 1, bite: 0 };
	let woven = blow.isWoven === true ? (weaveOf(game.progress)?.power ?? 1) : 1;
	let bite = isHolding ? 0 : blow.bite * woven + edge.bite + sprout.bite;
	let about = {
		bite,
		harm: isGear ? ("returned" as const) : ("spell" as const),
		isCritical: skill.isCritical,
		marks,
		...(isGear ? {} : { spell }),
		...(cast === undefined ? {} : { cast }),
	};
	let landing: Hit = {
		damage: damageOfSpell(spell),
		...hit,
		power: hit.power * skill.power * edge.power * sprout.power,
	};
	if (element === "ice" && !isGear) {
		let slow = Math.max(hit.effects?.slow ?? 0, frostOf(game.progress));
		if (slow > 0) landing.effects = { ...hit.effects, slow };
	}
	if (!isGear) {
		let { effects } = trophyEdge(game, foe, { ...hit, isSpell: true });
		landing.effects = joinEffects(landing.effects ?? hit.effects, effects);
	}
	let others = element === "lightning" ? shockedWith(game.room, foe, game.room.foes) : [];
	let from = { x: foe.x, y: foe.y };
	let land = landingWith(game, blow.given, stagger);
	let landed = land(foe, landing, { ...about, push });
	if (!landed) return false;
	if (!isHolding) showEdge(game, foe, edge);
	if (isSprouting) game.emit("sprouted", foe);
	for (let other of others) land(other, landing, about);
	if (element === "lightning" && !isGear && !JUMPERS.has(spell)) {
		leap(game, { from, hit: landing, land, struck: [foe, ...others] }, { ...about, spell }, note);
	}
	return true;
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
};

/** The lightning that already reaches many foes by itself, which Illapa leaves as it is. */
const JUMPERS: ReadonlySet<SpellId> = new Set<SpellId>(["chain-lightning", "storm"]);

/** Illapa's blessing: lightning jumps from the foe it strikes to the nearest ones, one after another. */
function leap(
	game: Game,
	{ from: first, hit, land, struck }: { from: Vector; hit: Hit; land: Landing; struck: Foe[] },
	{ spell, ...about }: Strike & { bite: number; spell: SpellId },
	note: (event: SpellEvent) => void,
): void {
	let { count, kept } = jumpsOf(game.progress);
	let from = first;
	for (let jump = 0; jump < count; jump++) {
		let distanceTo = ({ x, y }: Vector) => Math.hypot(x - from.x, y - from.y);
		let [next] = game.room.foes
			.filter((foe) => !struck.includes(foe) && !isBeaten(foe) && !isDodging(foe) && !isHiding(foe))
			.filter((foe) => distanceTo(foe) <= ILLAPA.reach && isClear(game.room, from, foe))
			.sort((a, b) => distanceTo(a) - distanceTo(b));
		if (next === undefined) return;
		struck.push(next);
		let to = { x: next.x, y: next.y };
		note({ kind: "bolt", spell, ...from, to });
		land(
			next,
			{ ...hit, power: hit.power * kept, direction: directionTo(from, to) },
			{ ...about, spell, bite: about.bite * kept, marks: ["jump"] },
		);
		from = to;
	}
}

/** Whether a spell can treat a wound here: once on each floor of a trip, however often it is visited. */
export function canMend({ floor, place, trip }: Pick<Game, "floor" | "place" | "trip">): boolean {
	return place === "floor" && !trip.healed.includes(floor);
}

/**
 * Treats some wounds of the character and answers how many. The floor remembers it only when there was
 * one to treat, and the trip keeps it through a save.
 */
function mend(game: Game, most: number): number {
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
		random,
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
		learn: (amount) => game.train("magic", amount),
		emit(event) {
			note(event);
			if (event.kind === "cast") sprout(game.hero, event.spell);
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
	let isMoving = move.x !== 0 || move.y !== 0;
	let before = magic.direction;
	magic.step(
		world,
		{
			spells,
			cancel,
			move,
			stick: aim.stick,
			front: isMoving ? move : FACINGS[hero.facing],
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
