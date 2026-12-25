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
import type { MagicStats } from "./magic/progress";
import type { SpellId } from "./magic/spells";
import type { Strike } from "./strikes";
import type { Controls, Foe, Progress, Property, Vector } from "./types";

import { FIXED_STEP, ILLAPA } from "./balance";
import { directionTo, FACINGS, facingOf } from "./combat";
import { damageOfSpell } from "./damage";
import { isClear } from "./floor";
import { isBeaten, isDodging, isHiding } from "./foes/state";
import { reflects, throwBack } from "./foes/traits";
import { amountOf, joinEffects } from "./gear";
import { edgeOf, frostOf, jumpsOf, weaveOf } from "./gods";
import { skilledBlow, tell } from "./growing";
import { masteryOf, worthOf } from "./growth/layers";
import { focusOf } from "./items";
import { magicStatsOf } from "./magic/progress";
import { SPELLBOOK } from "./magic/spells";
import { hurt, showEdge } from "./strikes";
import { trophyEdge } from "./trophies";
import { shockedWith } from "./world/conditions";
import { hitDummy } from "./yard";

/**
 * What the character's magic is capable of: its power comes from every point ever earned and from a staff
 * in the hands, and its mana from the points that count for mastery, like the rest of what a level is worth.
 */
export function magicOf(
	progress: Pick<Progress, "attributes" | "gear" | "god" | "growth" | "world">,
	effects: GrowthEffects,
): MagicStats {
	let { attributes, gear, growth } = progress;
	let focus = 1 + (focusOf(gear.right)?.power ?? 0);
	let { chant, echo, power } = magicStatsOf(worthOf(growth, attributes).magic, effects);
	let { mana, recovery } = magicStatsOf(masteryOf(growth, attributes).magic, effects);
	return { chant, echo, mana, power: power * focus, recovery, weave: weaveOf(progress) };
}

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
	let woven = blow.isWoven === true ? (weaveOf(game.progress)?.power ?? 1) : 1;
	let bite = isHolding ? 0 : blow.bite * woven + edge.bite;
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
		power: hit.power * skill.power * edge.power,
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
	let landed = hurt(game, foe, landing, stagger, { ...about, push });
	if (!landed) return false;
	if (!isHolding) showEdge(game, foe, edge);
	for (let other of others) hurt(game, other, landing, stagger, about);
	if (element === "lightning" && !isGear && !JUMPERS.has(spell)) {
		leap(
			game,
			{ from, hit: landing, stagger, struck: [foe, ...others] },
			{ ...about, spell },
			note,
		);
	}
	return true;
}

/** What lands without the favor of any god. */
const NO_EDGE: Readonly<Edge> = { power: 1, bite: 0, isSwift: false, isChilled: false };

/** The lightning that already reaches many foes by itself, which Illapa leaves as it is. */
const JUMPERS: ReadonlySet<SpellId> = new Set<SpellId>(["chain-lightning", "storm"]);

/** Illapa's blessing: lightning jumps from the foe it strikes to the nearest ones, one after another. */
function leap(
	game: Game,
	{ from: first, hit, stagger, struck }: { from: Vector; hit: Hit; stagger: number; struck: Foe[] },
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
		hurt(
			game,
			next,
			{ ...hit, power: hit.power * kept, direction: directionTo(from, to) },
			stagger,
			{
				...about,
				spell,
				bite: about.bite * kept,
				marks: ["jump"],
			},
		);
		from = to;
	}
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
		learn: (amount) => game.train("magic", amount),
		emit(event) {
			note(event);
			if (event.kind !== "cast" || game.practice !== null) return;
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
