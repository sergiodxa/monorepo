/**
 * A scripted player with a person's hands: it fights with whatever the character holds, from what the
 * page shows, and answers late or misses as often as its skill says. The same seed plays the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Danger } from "../services/game/caution/dangers";
import type { Game } from "../services/game/engine";
import type { SpellId } from "../services/game/magic/spells";
import type {
	Controls,
	Fixture,
	Foe,
	GameEvent,
	GodId,
	Hand,
	PotionKind,
	Vector,
	WeaponKind,
} from "../services/game/types";

import { calledBy } from "../services/game/allies/kinds/index";
import { FIXED_STEP, ILLAPA, MANA_POTION, STAMINA_COST } from "../services/game/balance";
import { dangersOf } from "../services/game/caution/dangers";
import { hazardsOf } from "../services/game/caution/hazards";
import { carefulWay, isMarred, isNasty } from "../services/game/caution/paths";
import { directionTo, FACINGS, facingOf } from "../services/game/combat";
import { KNEELING } from "../services/game/companions/balance";
import { NO_CONTROLS } from "../services/game/engine";
import { plightOf } from "../services/game/favors";
import { isClear, isDeep, isInSight, isSolid, sizeOf, TILE } from "../services/game/floor";
import { isBoss } from "../services/game/foes/bosses";
import { isAshes } from "../services/game/foes/falls";
import { mindOf } from "../services/game/foes/mind";
import {
	isAwake,
	isBeaten,
	isDodging,
	isGuarding,
	isHiding,
	isTired,
	isUnseen,
	moveOf,
} from "../services/game/foes/state";
import { canStray } from "../services/game/foes/stray";
import { otherHand, twoHanderOf, weaponsOf } from "../services/game/gear";
import { FIELD, REAPING } from "../services/game/growth/balance";
import { featAsked } from "../services/game/growth/feats";
import { boonOf } from "../services/game/magic/boons";
import { EARTHQUAKE } from "../services/game/magic/branches/earth/balance";
import { OVERFLOW } from "../services/game/magic/branches/energy/balance";
import { HEALING, SANCTUARY } from "../services/game/magic/branches/light/balance";
import { RING } from "../services/game/magic/branches/runes/balance";
import { BOOM } from "../services/game/magic/branches/sound/balance";
import { HURRICANE } from "../services/game/magic/branches/wind/balance";
import { SPELL_RANKS, SPELLBOOK } from "../services/game/magic/spells";
import { isVeiled } from "../services/game/veil";
import { SHOT } from "../services/game/weapons/bow";
import { guardHand, heldIn } from "../services/game/weapons/hands";
import { isShooting, isTwoHanded, MOVES, SHOTS } from "../services/game/weapons/moves";
import { HITS } from "../services/game/weapons/noise";
import { groundAt } from "../services/game/world/conditions";

/** How well a person plays. */
export interface Skill {
	/** The share of the attacks they do not see coming. */
	misses: number;
	/** How many seconds early or late they answer the rest. */
	error: number;
	/** The stamina they keep for a roll; zero for whoever spends it all. */
	reserve: number;
	/** Steps between seeing something and the fingers moving. */
	delay: number;
	/** The most steps between two presses of a button, over and over; a quick weapon is pressed faster. */
	taps: number;
	/** Seconds they look around on entering a room. */
	looks: number;
	/** The share of a floor's rooms they see before going down, the first times. */
	explores: number;
	/** Whether they walk around a shield instead of hitting it. */
	flanks: boolean;
	/** The wounds that send them home once the potions are gone. */
	patience: number;
	/** The condition of the sword or the armor that sends them home. */
	thrift: number;
}

/** The people who play: one who takes care, one in the middle, and one who presses buttons. */
export const SKILLS = {
	careful: {
		misses: 0.08,
		error: 0.07,
		reserve: 34,
		delay: 11,
		taps: 12,
		looks: 1.5,
		explores: 1,
		flanks: true,
		patience: 1,
		thrift: 0.35,
	},
	average: {
		misses: 0.2,
		error: 0.12,
		reserve: 30,
		delay: 14,
		taps: 13,
		looks: 1.5,
		explores: 0.75,
		flanks: true,
		patience: 2,
		thrift: 0.25,
	},
	clumsy: {
		misses: 0.35,
		error: 0.17,
		reserve: 0,
		delay: 20,
		taps: 11,
		looks: 1,
		explores: 0.5,
		flanks: false,
		patience: 2,
		thrift: 0.1,
	},
} as const satisfies Readonly<Record<string, Skill>>;

/** The name of a way of playing. */
export type SkillName = keyof typeof SKILLS;

/**
 * When a person answers an attack, in seconds before it lands: by rolling, or by raising a shield, which
 * they do early and hold, so meeting it in time to return it is half skill and half luck.
 */
const ANSWER = { roll: 0.14, block: 0.2, walks: 0.5 } as const;

/** The share of the attacks answered with a shield, for the followers of whoever rewards it or a roll. */
const BLOCKS: Readonly<Partial<Record<GodId, number>>> = {
	tyr: 0.6,
	athena: 0.75,
	hermes: 0,
	pachamama: 0.75,
};

/** The share of anyone else's. */
const BLOCKS_OTHERS = 0.3;

/** The gods of magic, whose followers keep away while they have mana. */
const MAGES: ReadonlySet<GodId | null> = new Set<GodId>([
	"kagutsuchi",
	"skadi",
	"illapa",
	"hecate",
	"amaterasu",
	"hades",
]);

/** The gods who reward an unbroken run of blows, whose followers keep their spells for foes out of reach. */
const BRAWLERS: ReadonlySet<GodId | null> = new Set<GodId>(["pollux"]);

/** How near a foe has to be for them to prefer a blow, in pixels. */
const BRAWLS = 34;

/** The missions fought with magic, by their god. */
const ORDEALS: ReadonlySet<GodId | null> = new Set<GodId>([
	"kagutsuchi",
	"illapa",
	"hecate",
	"odin",
	"poseidon",
]);

/** Seconds a follower of a god of magic fights from afar before closing in. */
const KITES = 35;

/** The seconds somebody spends trying to surprise the foes of a room. */
const STALKS = 12;

/** How far behind a foe counts as out of its sight, as the cosine from its front. */
const BACK = -0.4;

/** The seconds of warning under which nobody walks onto a place the floor is about to hurt from. */
const CROSSES = 1;

/** The pixels somebody has to leave behind to be getting somewhere, and the seconds they put up with less. */
const CAUGHT = { around: 16, after: 3 } as const;

/** How far from a foe that swims out of reach somebody waits for it to come out, in pixels. */
const BAITS = { near: 44, far: 66 } as const;

/** The share of the openings used for a charged attack, for the followers of whoever rewards it. */
const CHARGES: Readonly<Partial<Record<GodId, number>>> = { kagutsuchi: 0.6, thor: 0.6 };

/** The share of anybody whose god asks for charged attacks on this level. */
const CHARGES_ASKED = 0.6;

/** The share of anyone else's. */
const CHARGES_OTHERS = 0.15;

/** Seconds an arrow is held past a full draw by somebody whose god asks for whole ones. */
const FIRMLY = 0.05;

/** How far ahead somebody looks where they step, in pixels, and the turns they try to keep off spikes, in radians. */
const AHEAD = [8, 16] as const;
const TURNS = [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.2, -2.2] as const;

/** How advanced a spell is, from 0. */
function rankOf(spell: SpellId): number {
	return SPELL_RANKS.indexOf(SPELLBOOK[spell].rank);
}

/** How close a foe has to be for a spell around the character to be worth it; the other two take the room. */
const AROUND: Readonly<Partial<Record<SpellId, number>>> = {
	storm: Infinity,
	hurricane: HURRICANE.radius,
	sanctuary: SANCTUARY.radius,
	healing: HEALING.radius,
	earthquake: EARTHQUAKE.radius,
	"runic-circle": RING.radius,
	overflow: OVERFLOW.radius,
	eclipse: Infinity,
	invisibility: 130,
	"enchanted-edge": 60,
	"floating-shield": 110,
	"battle-cry": 48,
	banner: 70,
	barrier: 60,
	"shield-wall": 90,
	"medusa-gaze": 100,
	"hard-skin": 70,
	frenzy: 150,
	boom: BOOM.radius,
};

/** From how far a spell is worth casting. */
function castReach(spell: SpellId): number {
	return AROUND[spell] ?? SPELLBOOK[spell].numbers.range;
}

/** How far the first hit of a weapon reaches. */
function reachOf(weapon: WeaponKind | "fists"): number {
	return isShooting(weapon) ? Infinity : MOVES[weapon].chain[0]!.reach;
}

/** How somebody has decided to answer an attack. */
interface Answer {
	kind: "roll" | "block";
	/** Seconds left at which they do it. */
	at: number;
}

/** The spells that stay on the character, which are worth nothing before a fight and would wake whoever sleeps. */
const CARRIED: ReadonlySet<SpellId> = new Set<SpellId>([
	"enchanted-edge",
	"floating-shield",
	"battle-cry",
	"barrier",
	"hard-skin",
	"frenzy",
]);

/** How far every foe has to be for somebody who fights to chant, and how near an ally one is busy with it. */
const CHANTS = { away: 85, held: 45 } as const;

/** The life under which somebody calls an ally again, and how near a foe is too near for a caller. */
const CALLS = { again: 0.2, keeps: 85, wakes: 18 } as const;

/** How near somebody who slips past the foes lets one come before they hide, in pixels. */
const HIDES = 110;

/** How much nearer a foe their god helps with looks to somebody, in pixels. */
const HELPED = 40;

/** How much nearer a foe a companion has opened looks, and one that is on top of whoever is being taken down, in pixels. */
const OPENED = 90;
const PROTECTS = 50;

/**
 * How somebody goes to help whoever kneels: how far every foe has to be, how near they stand to do it, and
 * the seconds to spare under which they go with foes around, as long as none is this close.
 */
const AIDS = { calm: 80, near: 20, spare: 4, close: 34 } as const;

/**
 * When somebody drinks for the fight: how far every foe has to be for each potion, in pixels; how far they
 * keep from a way out while they back away for it, and for how many seconds; and the foes awake, or the life
 * of one, that make a fight worth a potion of stamina for
 * whoever is tired.
 */
const DRINKS = {
	exits: 60,
	mana: 65,
	backs: 4,
	stamina: 50,
	foes: 2,
	life: 0.8,
} as const;

/** Steps between seeing what the belt has in hand and the next press. */
const LOOKS_AT_BELT = 6;

/** What takes whoever steps on it somewhere else. */
const WAYS_OUT: ReadonlySet<Fixture["kind"]> = new Set<Fixture["kind"]>([
	"passage",
	"stairs-down",
	"stairs-up",
]);

/** Holds the buttons of one game. */
export class Player {
	/** Seconds played. */
	time = 0;
	/** Hears everything that happens, as it does. */
	onEvent: (event: GameEvent) => void = () => {};
	readonly skill: Skill;
	/** Whether they leave every blow to their allies, and only call them. */
	isCaller = false;
	/** Whether they only cast, keeping away while the mana comes back, and never strike. */
	isCaster = false;
	/** Whether they never cast, so only the weapon tells how far they get. */
	isMundane = false;
	/** Whether they keep away while they have mana; without a word, only the followers of the gods of magic. */
	keepsAway: boolean | null = null;
	/** Whether they try to surprise whoever has not seen them; without a word, only the followers of Neith. */
	stalks: boolean | null = null;
	/** Whether they keep their spells for foes out of reach; without a word, only the followers of Thor and Pollux. */
	brawls: boolean | null = null;
	protected tick = 0;
	#isResting = false;
	/** The step they last pressed something of the belt. */
	#touched = -Infinity;
	/** When they began to back away to drink mana, or null while they do not. */
	#dryFrom: number | null = null;
	#random: SeededRandom;
	#answers = new Map<object | string, Answer | null>();
	/** The hand holding a charged attack back, while it does. */
	#charging: Hand | null = null;
	/** The moment of the next time it thinks of charging. */
	#thinks = 0;

	/** Sits down to play; the seed decides every mistake. */
	constructor(
		readonly game: Game,
		skill: SkillName,
		seed: number,
	) {
		this.skill = SKILLS[skill];
		this.#random = createRandom(`player-${seed}`);
	}

	/** Whether the character lies on the floor. */
	get isFallen(): boolean {
		return this.game.hero.action.kind === "fallen";
	}

	/** Plays one step with some buttons held. */
	step(controls: Partial<Controls> = {}): void {
		this.tick++;
		this.time += FIXED_STEP;
		this.game.step({ ...NO_CONTROLS, ...controls });
		for (let event of this.game.takeEvents()) this.onEvent(event);
	}

	/**
	 * Fights until nobody in sight is left; answers whether the character is still up. What it decides
	 * reaches the buttons a moment later, as it does for a person; their feet follow what they see, and roll
	 * through what holds them in one spot.
	 */
	fight(seconds = 120): boolean {
		let ends = this.time + seconds;
		this.#answers.clear();
		this.#charging = null;
		this.#patience = this.time + STALKS;
		this.#distant = this.time + (this.#isOrdeal ? KITES * 2 : KITES);
		let waiting = Array.from({ length: this.skill.delay }, (): Partial<Controls> => ({}));
		while (this.foes().length > 0 && !this.isFallen && this.time < ends) {
			let now = this.#defending(this.act());
			waiting.push(now);
			let late = waiting.shift()!;
			let isAnswer = late.dodge === true || late.left === true || late.right === true;
			let move = this.#footing(now);
			let isHeld = !isAnswer && this.tick % 60 === 0 && this.isCaught(move);
			this.step(isAnswer ? late : { ...late, move, dodge: isHeld });
		}
		return !this.isFallen && this.time < ends;
	}

	/**
	 * Where the feet go: the way they chose, or the closest one to it that stays off spikes, spores and whatever the
	 * floor is about to do, which anyone sees while backing away. Whoever strikes keeps facing the foe.
	 */
	#footing({ left, move = NO_CONTROLS.move, right }: Partial<Controls>): Vector {
		let { hero, room } = this.game;
		let isStill = move.x === 0 && move.y === 0;
		if (this.isCaught(move)) return move;
		if (isStill || left === true || right === true || isNasty(room, hero)) return move;
		let turned = TURNS.map((angle) => ({
			x: move.x * Math.cos(angle) - move.y * Math.sin(angle),
			y: move.x * Math.sin(angle) + move.y * Math.cos(angle),
		}));
		let isChasing = this.#goal !== null && isMarred(room, this.#goal);
		let goesIn = isChasing || this.#isOnWay;
		let isKept = (at: Vector) => isNasty(room, at) && !(goesIn && isMarred(room, at));
		let safe = turned.find((way, index) =>
			AHEAD.every((far) => {
				let [x, y] = [hero.x + way.x * far, hero.y + way.y * far];
				if (isKept({ x, y }) || this.#isLit({ x, y })) return false;
				return index === 0 || !isSolid(room, x, y);
			}),
		);
		return safe ?? NO_CONTROLS.move;
	}

	/** Keeps someone who defends a place inside of it, whatever else they are doing. */
	#defending(controls: Partial<Controls>): Partial<Controls> {
		let { field, hero } = this.game;
		if (field === null) return controls;
		let far = Math.hypot(field.x - hero.x, field.y - hero.y);
		let { move } = controls;
		if (far < FIELD.radius * 0.6 || (far < FIELD.radius && controls.dodge === true))
			return controls;
		let home = directionTo(hero, field);
		if (move !== undefined && move.x * home.x + move.y * home.y > 0) return controls;
		return { ...controls, move: far > FIELD.radius * 0.85 ? home : NO_CONTROLS.move, run: false };
	}

	/** The foe they are going for, whom they follow into webs, puffballs and poison, and keep to while all sleep. */
	#goal: Foe | null = null;

	/** Where they were when they last got somewhere, and when. */
	#spot = { x: 0, y: 0, since: 0 };

	/** Whether their last move follows a way through the room, which already goes around whatever it can. */
	#isOnWay = false;

	/** When the player stops trying to surprise anyone in this fight. */
	#patience = 0;

	/** When a follower of a god of magic stops keeping away, and fights with the weapon between spells. */
	#distant = 0;

	/** Seconds between deciding something and doing it. */
	get #lag(): number {
		return this.skill.delay * FIXED_STEP;
	}

	/** The foes in sight that still fight. */
	foes(): Foe[] {
		return this.game.room.foes.filter((foe) => !isBeaten(foe) && !isHiding(foe));
	}

	/** Chooses what to hold now. */
	protected act(): Partial<Controls> {
		let { game } = this;
		let { hero } = game;
		this.#isOnWay = false;
		let reaping = this.#reap();
		if (reaping !== null) return reaping;
		let danger = this.#threat();
		if (danger !== undefined && this.#isUrgent(danger)) {
			this.#charging = null;
			return this.#avoid(danger, this.#answerTo(danger.source)!);
		}
		let aid = this.aid();
		if (aid !== null) return aid;
		let near = this.foes()
			.filter((foe) => !isDodging(foe))
			.sort((a, b) => this.#worth(a) - this.#worth(b));
		let isQuiet = !near.some(isAwake);
		let target = near.find((foe) => !isUnseen(foe) || !this.#isSwimming(foe));
		if (isQuiet && this.#goal !== null && near.includes(this.#goal)) target = this.#goal;
		this.#goal = target ?? null;
		if (target === undefined) return near[0] === undefined ? {} : this.#bait(near[0]);
		let distance = Math.hypot(target.x - hero.x, target.y - hero.y);
		let thirst = danger === undefined ? this.#thirst(distance) : null;
		if (thirst !== null) return this.#drink(thirst);
		if (danger === undefined && this.#makesRoom()) {
			return { move: this.#wayOut(target), run: hero.stamina > 50 };
		}
		let magic = this.isMundane
			? null
			: (this.#summon(target) ?? (this.#isProxy ? null : this.#conjure(target, distance)));
		if (magic !== null) return magic;
		if (this.isCaller || this.#isProxy) return this.#stayBehind(target, distance);
		if (this.isCaster) return distance < CALLS.keeps ? { move: this.#wayOut(target) } : {};
		let { reserve } = this.skill;
		let full = game.effects.stamina;
		if (hero.stamina < reserve) this.#isResting = true;
		if (hero.stamina > Math.min(full * 0.9, reserve + 36)) this.#isResting = false;
		let held = heldIn(game.progress.gear, this.#own)?.weapon;
		let isArcher = held !== undefined && isShooting(held);
		if (this.#isResting && (isArcher || !this.#isOpen(target))) {
			this.#charging = null;
			return distance < 70 ? { move: directionTo(target, hero) } : {};
		}
		if (isArcher) return this.#shoot(target, distance);
		if (this.#isMissionOf("morrigan") && target.poisoned < 0.4 && target.life < 1.5) {
			return { move: distance < 80 ? this.#wayOut(target) : NO_CONTROLS.move };
		}
		if (this.#isMissionOf("ogun") && this.time < this.#distant) return this.#gather(target);
		if (
			(this.stalks ?? game.progress.god === "neith") &&
			!isAwake(target) &&
			this.time < this.#patience
		) {
			return this.#stalk(target, distance);
		}
		return this.#strike(target, distance);
	}

	/** Whether they are holding back until their stamina returns. */
	get isTired(): boolean {
		return this.#isResting;
	}

	/** Whether they know spells and have mana for none of them. */
	get isDry(): boolean {
		let { magic } = this.game;
		let known = magic.progress.slots.flatMap((_, slot) => magic.status(slot) ?? []);
		return known.length > 0 && !known.some(({ affordable }) => affordable);
	}

	/**
	 * What somebody would drink with the nearest foe this far away: to heal first, mana once there is none
	 * for any spell and the potion is not wasted, and stamina before a
	 * boss or a crowd, or when they tire in a fight that will last.
	 */
	#thirst(distance: number): PotionKind | null {
		let { hero, progress } = this.game;
		let { belt } = progress;
		if (hero.wounds > 0 && belt.potions > 0 && distance > 90) return "potion";
		let awake = this.foes().filter(isAwake);
		if (awake.length === 0) return null;
		if (this.#wantsMana() && distance > DRINKS.mana) return "mana";
		let isTired = this.#isResting || hero.stamina < this.skill.reserve + 10;
		let isLong = awake.length >= DRINKS.foes || awake.some(({ life }) => life > DRINKS.life);
		let isHard = awake.length > DRINKS.foes || awake.some(({ species }) => isBoss(species));
		let isWorth = isHard || (isLong && isTired);
		if (belt.stamina === 0 || (hero.tireless ?? 0) > 0 || !isWorth) return null;
		return distance > DRINKS.stamina ? "stamina" : null;
	}

	/** Whether they carry mana to drink and have none for any spell, with most of a potion to gain from it. */
	#wantsMana(): boolean {
		let { magic, magicStats, progress } = this.game;
		let hasRoom = magic.mana <= magicStats.mana * (1 - Math.min(0.5, MANA_POTION.share));
		return progress.belt.mana > 0 && !this.isMundane && !this.#isBout && this.isDry && hasRoom;
	}

	/** Whether they step away from whoever is near to drink mana, which they give up after some seconds. */
	#makesRoom(): boolean {
		let { hero, room } = this.game;
		let isLeaving = room.fixtures.some(
			({ kind, x, y }) => WAYS_OUT.has(kind) && Math.hypot(x - hero.x, y - hero.y) < DRINKS.exits,
		);
		if (isLeaving || !this.#wantsMana() || !this.foes().some(isAwake)) {
			this.#dryFrom = null;
			return false;
		}
		this.#dryFrom ??= this.time;
		return this.time - this.#dryFrom < DRINKS.backs;
	}

	/**
	 * Presses what chooses a potion on the belt, and then what drinks it. They see what the belt has in hand
	 * before each press, so the return stone is never the one they use and no second potion follows the first.
	 */
	#drink(potion: PotionKind): Partial<Controls> {
		let { belt } = this.game.progress;
		let isSettled = this.tick - this.#touched > this.skill.delay + LOOKS_AT_BELT;
		let isChosen = belt.selected === potion;
		if (isChosen && potion === "potion" && isSettled) return { item: this.tick % 6 === 0 };
		if (!isSettled || this.game.hero.action.kind === "drink") return {};
		this.#touched = this.tick;
		return isChosen ? { item: true } : { swap: true };
	}

	/**
	 * Goes to whoever is on their knees and helps them up, with the foes far enough or little time left; null
	 * while nobody is, or it is no moment for it.
	 */
	protected aid(): Partial<Controls> | null {
		let { allies, hero, room } = this.game;
		let kneeling = allies.filter(({ action, mate }) => mate !== null && action.kind === "kneel");
		let [ally] = kneeling.sort(
			(a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y),
		);
		if (ally === undefined) return null;
		let far = Math.hypot(ally.x - hero.x, ally.y - hero.y);
		let left = KNEELING.lasts - ally.action.time - KNEELING.helps - far / 70;
		let threats = this.foes()
			.filter(isAwake)
			.map((foe) =>
				Math.min(
					Math.hypot(foe.x - ally.x, foe.y - ally.y),
					Math.hypot(foe.x - hero.x, foe.y - hero.y),
				),
			);
		let closest = Math.min(...threats, Infinity);
		let isTime = closest > AIDS.calm || (left < AIDS.spare && closest > AIDS.close);
		if (!isTime) return null;
		this.#charging = null;
		if (far > AIDS.near) return { move: carefulWay(room, hero, ally) };
		return { dodge: true };
	}

	/** Whether a companion has left a foe open and they have seen it. */
	#isOffered(foe: Foe): boolean {
		let opened = foe.mind?.opened ?? null;
		return opened !== null && this.#answerTo(opened) !== null;
	}

	/** Whether a foe is on top of somebody who cannot defend themselves. */
	#isHarassing(foe: Foe): boolean {
		return this.game.allies.some(
			(ally) =>
				ally.kind === "escorted" && Math.hypot(foe.x - ally.x, foe.y - ally.y) < PROTECTS * 1.4,
		);
	}

	/** Whether the foes are the ones a god wants beaten with magic alone. */
	get #isOrdeal(): boolean {
		let { game } = this;
		return ORDEALS.has(game.progress.god) && this.foes().some((foe) => foe.isMission === true);
	}

	/** Whether the foes have to be beaten with the fists alone. */
	get #isBout(): boolean {
		return this.#isMissionOf("pollux");
	}

	/** Whether the allies have to beat the foes, with no blow nor spell of the character's own. */
	get #isProxy(): boolean {
		return this.#isMissionOf("hades");
	}

	/** Whether the foes have to fall together, for which only what jumps between them is worth casting. */
	get #isCluster(): boolean {
		return this.#isMissionOf("illapa");
	}

	/** Whether a spell would reach the whole group at once: thunder, with each of them near another. */
	#isWhole(spell: SpellId): boolean {
		let foes = this.foes();
		let isNear = (one: Foe) =>
			foes.some((other) => {
				let far = Math.hypot(one.x - other.x, one.y - other.y);
				return other !== one && far < ILLAPA.reach * 0.8;
			});
		let { element } = SPELLBOOK[spell];
		let isThunder = element === "lightning" || element === "sound";
		return isThunder && (foes.length < 2 || foes.every(isNear));
	}

	/** Whether Hecate still waits for a spell to reach the group of her mission. */
	#isAsked(spell: SpellId): boolean {
		if (this.#isMissionOf("odin")) return SPELLBOOK[spell].element === "runes";
		if (this.#isMissionOf("poseidon")) return SPELLBOOK[spell].element === "water";
		let met = this.game.trip.attempt?.spells ?? [];
		return this.#isMissionOf("hecate") && !met.includes(spell);
	}

	/** Whether the foes in sight are the mission of a god. */
	#isMissionOf(god: GodId): boolean {
		return this.game.progress.god === god && this.foes().some((foe) => foe.isMission === true);
	}

	/** What to do right now to avoid an attack on its way, or null while there is none, as it walks past. */
	protected evade(): Partial<Controls> | null {
		let danger = this.#threat();
		if (danger === undefined || !this.#isUrgent(danger)) return null;
		return this.#avoid(danger, this.#answerTo(danger.source)!);
	}

	/** The first thing on its way to them that they have noticed. */
	#threat(): Danger | undefined {
		let seen = dangersOf(this.game).filter(({ source }) => this.#answerTo(source) !== null);
		return seen.find((danger) => this.#isUrgent(danger)) ?? seen[0];
	}

	/** Whether it is time to do something about a danger: at once when the floor warns of it. */
	#isUrgent({ isPlain, left }: Danger): boolean {
		return isPlain === true || left < ANSWER.walks + this.#lag;
	}

	/** Whether the floor of a point is about to hurt, as far as they have noticed. */
	#isLit(at: Vector): boolean {
		return hazardsOf(this.game).some(
			({ left, source }) => left(at) < CROSSES && this.#answerTo(source) !== null,
		);
	}

	/**
	 * What to hold while walking somewhere with no foe around: off what the floor is about to do, still while the
	 * next step would be on it, and on the way otherwise.
	 */
	protected treading(controls: Partial<Controls>): Partial<Controls> {
		let { hero } = this.game;
		let { move = NO_CONTROLS.move } = controls;
		let under = hazardsOf(this.game).find(
			({ left, source }) => left(hero) < Infinity && this.#answerTo(source) !== null,
		);
		if (under !== undefined) return { move: under.wayOut(hero), run: true };
		let isAhead = AHEAD.some((far) =>
			this.#isLit({ x: hero.x + move.x * far, y: hero.y + move.y * far }),
		);
		return isAhead ? {} : controls;
	}

	/** Whether a foe is in deep water or lava, where nobody can follow it. */
	#isSwimming({ x, y }: Foe): boolean {
		return isDeep(groundAt(this.game.room, { x, y }));
	}

	/**
	 * Whether they have been trying to get somewhere for a while without leaving a spot, after which anybody goes
	 * over what they were keeping off.
	 */
	protected isCaught(move: Vector): boolean {
		let { hero } = this.game;
		let { since, x, y } = this.#spot;
		let isAway = Math.hypot(hero.x - x, hero.y - y) > CAUGHT.around;
		if (isAway) this.#spot = { x: hero.x, y: hero.y, since: this.time };
		else if (move.x === 0 && move.y === 0) this.#spot.since += FIXED_STEP;
		return !isAway && this.time - since > CAUGHT.after;
	}

	/** Stands where a foe that swims out of reach comes out to bite: neither on its bank nor out of its sight. */
	#bait(foe: Foe): Partial<Controls> {
		let { hero } = this.game;
		let distance = Math.hypot(foe.x - hero.x, foe.y - hero.y);
		if (distance < BAITS.near) return { move: this.#wayOut(foe) };
		return distance > BAITS.far ? { move: this.#way(foe) } : {};
	}

	/** Calls the most advanced ally that is missing or about to fall, or null when none is or none can come. */
	#summon(target: Foe): Partial<Controls> | null {
		let { allies, hero, magic } = this.game;
		if (magic.chant !== null || this.#isBout) return null;
		let slots = magic.progress.slots.map((_, slot) => magic.status(slot));
		let ready = slots.flatMap((status, slot) => {
			let kind = status === null ? null : calledBy(status.known.spell);
			if (kind === "raised" && this.game.lastBeaten === null) return [];
			if (status === null || kind === null || !status.affordable || status.cooling > 0) return [];
			let life = allies.find((ally) => ally.kind === kind)?.life ?? 0;
			return life > CALLS.again ? [] : [{ slot, rank: rankOf(status.known.spell) }];
		});
		let [best] = ready.sort((a, b) => b.rank - a.rank);
		if (best === undefined) return null;
		let isDown = this.tick % 8 < 4;
		let aim = directionTo(hero, target);
		return { aim, spells: slots.map((_, slot) => isDown && slot === best.slot) };
	}

	/** Keeps away from the foes that fight, and goes near one that has noticed nobody so the fight begins. */
	#stayBehind(target: Foe, distance: number): Partial<Controls> {
		let { allies, hero } = this.game;
		if (this.foes().some(isAwake)) {
			let isChased = distance < CALLS.keeps;
			return isChased ? { move: this.#wayOut(target), run: hero.stamina > 50 } : {};
		}
		return allies.length > 0 && distance > CALLS.wakes ? { move: this.#way(target) } : {};
	}

	/**
	 * Casts the most advanced spell that is ready and reaches a foe, holding its button through a chant.
	 * Followers of a god of magic keep their distance while mana is left; null leaves the turn to the weapon.
	 */
	#conjure(target: Foe, distance: number): Partial<Controls> | null {
		let { hero, magic, progress, room } = this.game;
		let aim = directionTo(hero, target);
		if (magic.chant !== null) {
			let { length, slot, time } = magic.chant;
			let isOver = time >= length;
			return { aim, spells: magic.progress.slots.map((_, index) => !isOver && index === slot) };
		}
		if (magic.going !== null && this.#keeps(magic.going, target, distance)) {
			let move = distance < 80 ? this.#wayOut(target) : NO_CONTROLS.move;
			return { aim, move, spells: magic.progress.slots.map((_, index) => index === magic.going) };
		}
		let known = magic.progress.slots.flatMap((_, slot) => {
			let status = magic.status(slot);
			return status === null ? [] : [{ slot, ...status }];
		});
		if (known.length === 0 || this.#isBout || this.#isMissionOf("ogun")) return null;
		if ((this.brawls ?? BRAWLERS.has(progress.god)) && distance < BRAWLS) return null;
		let isMage = this.isCaster || (this.keepsAway ?? MAGES.has(progress.god));
		let isSeen = this.isCaster
			? this.#hasShot(target) && (!this.#isInDoorway || distance < 40)
			: isInSight(room, hero, target);
		let ready = known
			.filter(({ affordable, cooling }) => affordable && cooling === 0)
			.filter(({ known: { spell } }) => calledBy(spell) === null && this.#fools(spell))
			.filter(({ known: { spell } }) => this.#isWanted(spell, target))
			.filter(({ known: { spell } }) => distance < castReach(spell) * 0.85)
			.filter(({ known: { spell } }) => !this.#isCluster || this.#isWhole(spell))
			.filter(({ known: { spell } }) => isMage || this.#hasTime(spell))
			.sort(
				(a, b) =>
					Number(this.#isAsked(b.known.spell)) - Number(this.#isAsked(a.known.spell)) ||
					Number(b.isWoven) - Number(a.isWoven) ||
					(rankOf(b.known.spell) - rankOf(a.known.spell)) * (this.#isWorthIt(target) ? 1 : -1),
			);
		let [best] = ready;
		if (best !== undefined && isSeen) {
			let isDown = this.tick % 8 < 4;
			return { aim, spells: known.map(({ slot }) => isDown && slot === best.slot) };
		}
		if (!isMage || (!this.isCaster && this.time > this.#distant)) return null;
		let hasMana = known.some(({ affordable }) => affordable);
		if (!hasMana && !this.#isOrdeal) return null;
		if (distance < 80 && (isSeen || !this.isCaster)) {
			return { move: this.#wayOut(target), run: hero.stamina > 50 };
		}
		let asked = known.filter(({ known: { spell } }) => this.#isAsked(spell));
		let useful = asked.length > 0 ? asked : known;
		let near = Math.max(...useful.map(({ known: { spell } }) => castReach(spell) * 0.8));
		return !hasMana || (isSeen && distance < near) ? {} : { move: this.#way(target) };
	}

	/** Whether they keep the button of a spell that goes on held: while it reaches somebody and nobody is on them. */
	#keeps(slot: number, target: Foe, distance: number): boolean {
		let { hero, magic, room } = this.game;
		let { spell } = magic.progress.slots[slot]!;
		return distance > 26 && distance < castReach(spell) && isInSight(room, hero, target);
	}

	/** Whether a spell that deceives has somebody to deceive now; every other spell does. */
	#fools(spell: SpellId): boolean {
		let awake = this.foes().filter(isAwake);
		if (spell === "invisibility") return awake.length > 0 && !isVeiled(this.game.hero);
		if (spell !== "confusion") return true;
		return awake.filter((foe) => canStray(this.game, foe)).length > 1;
	}

	/** Leaves a decoy or goes unseen when somebody is near, to walk past them; null when there is no need or no mana. */
	protected hide(): Partial<Controls> | null {
		let { allies, hero, magic } = this.game;
		if (isVeiled(hero) || allies.some(({ kind }) => kind === "decoy")) return null;
		let near = this.foes().filter(
			(foe) => isAwake(foe) && Math.hypot(foe.x - hero.x, foe.y - hero.y) < HIDES,
		);
		if (near.length === 0) return null;
		let slots = magic.progress.slots.map((_, slot) => magic.status(slot));
		let best = slots.findIndex(
			(status) =>
				(status?.known.spell === "invisibility" || status?.known.spell === "decoy") &&
				status.affordable &&
				status.cooling === 0,
		);
		if (best === -1) return null;
		let aim = directionTo(hero, near[0]!);
		return { aim, spells: slots.map((_, slot) => slot === best && this.tick % 8 < 4) };
	}

	/** Whether a spell that stays on the character is missing, with the fight begun; any other always is. */
	#isWanted(spell: SpellId, target: Foe): boolean {
		if (!CARRIED.has(spell)) return true;
		return isAwake(target) && boonOf(this.game.hero, spell) === null;
	}

	/**
	 * Whether somebody who fights has the time to say the chant of a spell: every foe that has noticed them is
	 * too far to reach them before it ends, or busy with an ally.
	 */
	#hasTime(spell: SpellId): boolean {
		let { chant } = SPELLBOOK[spell].numbers;
		let { allies, hero } = this.game;
		if (chant === 0) return true;
		return this.foes()
			.filter(isAwake)
			.every((foe) => {
				let isHeld = allies.some(
					(ally) => Math.hypot(foe.x - ally.x, foe.y - ally.y) < CHANTS.held,
				);
				return isHeld || Math.hypot(foe.x - hero.x, foe.y - hero.y) > CHANTS.away;
			});
	}

	/** Whether a foe deserves an expensive spell: whoever only casts keeps those for a group or a tough one. */
	#isWorthIt(target: Foe): boolean {
		if (!this.isCaster || target.life > 1.2) return true;
		return this.foes().some(
			(foe) => foe !== target && Math.hypot(foe.x - target.x, foe.y - target.y) < 45,
		);
	}

	/** How it answers an attack, decided the first time it sees it; null for one it misses. */
	#answerTo(source: object | string): Answer | null {
		let known = this.#answers.get(source);
		if (known !== undefined) return known;
		let { god } = this.game.progress;
		let blocks = this.#random.bool((god === null ? null : BLOCKS[god]) ?? BLOCKS_OTHERS);
		let kind: Answer["kind"] = blocks && this.#canBlock(source) ? "block" : "roll";
		let at = Math.max(0.02, ANSWER[kind] + this.#random.float(-this.skill.error, this.skill.error));
		let answer = this.#random.bool(this.skill.misses) ? null : { kind, at };
		this.#answers.set(source, answer);
		return answer;
	}

	/** The hand it strikes with first: the one whose weapon reaches further, whichever side it is on. */
	get #own(): Hand {
		let { gear } = this.game.progress;
		let reachIn = (hand: Hand) => {
			let held = heldIn(gear, hand);
			return held === null ? -1 : reachOf(held.weapon);
		};
		return reachIn("left") > reachIn("right") ? "left" : "right";
	}

	/** Whether the hands can guard against an attack: a shield stops them all, a pair of cestus no arrow. */
	#canBlock(source: object | string): boolean {
		let { gear } = this.game.progress;
		if (guardHand(gear) === null) return false;
		return twoHanderOf(gear) === null || typeof source !== "string";
	}

	/** Steps out of the way of an attack, rolls through it, or meets it with a shield. */
	#avoid({ from, left, way }: Danger, { at, kind }: Answer): Partial<Controls> {
		let { effects, hero } = this.game;
		let cost = STAMINA_COST.dodge * effects.cost * effects.rollCost;
		let guard = guardHand(this.game.progress.gear);
		if (kind === "block" && from !== null && guard !== null) {
			if (hero.guard === null && facingOf(from) !== hero.facing) return { move: from };
			return { [guard]: left <= at + this.#lag };
		}
		let move = this.#staying(way);
		if (left > at + this.#lag) return { move };
		if (hero.stamina < cost && from !== null && guard !== null) return { [guard]: true };
		return { move, dodge: this.tick % 2 === 0 };
	}

	/** A way out of an attack that keeps to the room while the foes of a mission are in it. */
	#staying(way: Vector): Vector {
		let { hero, room } = this.game;
		if (!this.#isInDoorway || !this.foes().some((foe) => foe.isMission === true)) return way;
		let { columns, rows } = sizeOf(room);
		let inside = directionTo(hero, { x: (columns * TILE) / 2, y: (rows * TILE) / 2 });
		return way.x * inside.x + way.y * inside.y > 0 ? way : inside;
	}

	/**
	 * Comes up to a foe that has not noticed, by the back it cannot see, with a charged attack held from
	 * where nobody hears it and let go at the edge of its reach.
	 */
	#stalk(target: Foe, distance: number): Partial<Controls> {
		let { hero, progress } = this.game;
		let own = this.#own;
		let held = heldIn(progress.gear, own)!;
		if (isShooting(held.weapon)) return {};
		let { charged } = MOVES[held.weapon];
		let front = FACINGS[target.facing];
		let away = directionTo(target, hero);
		let isBehind = away.x * front.x + away.y * front.y < BACK;
		if (!isBehind) {
			let side = away.x * -front.y + away.y * front.x >= 0 ? 1 : -1;
			let goal = {
				x: target.x - front.x * 60 - front.y * side * 60,
				y: target.y - front.y * 60 + front.x * side * 60,
			};
			return { move: carefulWay(this.game.room, hero, goal) };
		}
		let isReady = hero.action.kind === "charge" && hero.action.time >= charged.hold;
		if (isReady && distance < charged.reach + 2) return { move: directionTo(hero, target) };
		if (hero.action.kind === "charge" || hero.action.kind === "swing") {
			return { move: this.#way(target), [own]: true };
		}
		let quiet = HITS[held.weapon] + 6;
		if (distance > quiet + 14) return { move: this.#way(target) };
		if (distance < quiet) {
			this.#patience = 0;
			return this.#strike(target, distance);
		}
		return { move: directionTo(hero, target), [own]: true };
	}

	/** Swings at a group that has to fall to one swing once enough of it is in reach, whatever comes, or null. */
	#reap(): Partial<Controls> | null {
		let { hero, progress } = this.game;
		let own = this.#own;
		let weapon = heldIn(progress.gear, own)?.weapon;
		if (!this.#isMissionOf("ogun") || weapon === undefined || isShooting(weapon)) return null;
		let { arc, reach } = MOVES[weapon].chain[0]!;
		let near = this.foes()
			.filter(({ isMission, x, y }) => isMission && Math.hypot(x - hero.x, y - hero.y) < reach)
			.map((foe) => directionTo(hero, foe));
		let isAhead = (to: Vector, way: Vector) => way.x * to.x + way.y * to.y > Math.cos(arc / 2);
		let to = near.find((one) => near.filter((way) => isAhead(one, way)).length >= REAPING.once);
		return to === undefined ? null : { move: to, [own]: this.tick % 4 === 0 };
	}

	/** Walks into the middle of a group, and draws it together once there. */
	#gather(target: Foe): Partial<Controls> {
		let { hero, progress } = this.game;
		let { weapon } = heldIn(progress.gear, this.#own)!;
		if (isShooting(weapon)) return {};
		let { reach } = MOVES[weapon].chain[0]!;
		let foes = this.foes();
		let sum = foes.reduce((all, { x, y }) => ({ x: all.x + x, y: all.y + y }), { x: 0, y: 0 });
		let middle = { x: sum.x / foes.length, y: sum.y / foes.length };
		let isInside = Math.hypot(middle.x - hero.x, middle.y - hero.y) < reach;
		if (isInside) return { move: directionTo(target, middle) };
		return { move: carefulWay(this.game.room, hero, middle) };
	}

	/** Whether the god asks for charged attacks on this level. */
	get #isAskedToCharge(): boolean {
		let { god, growth } = this.game.progress;
		return god !== null && featAsked(growth, god) === "charged";
	}

	/** The share of the openings used for a charged attack. */
	get #chargeShare(): number {
		if (this.#isAskedToCharge) return CHARGES_ASKED;
		let { god } = this.game.progress;
		return (god === null ? null : CHARGES[god]) ?? CHARGES_OTHERS;
	}

	/** Walks up to a foe, around its shield when it has one, and strikes it with either hand. */
	#strike(target: Foe, distance: number): Partial<Controls> {
		let { hero, progress, room } = this.game;
		let to = directionTo(hero, target);
		let own = this.#own;
		let { weapon } = heldIn(progress.gear, own)!;
		if (isShooting(weapon)) return {};
		let { chain, charged } = MOVES[weapon];
		let pair = weaponsOf(progress.gear);
		let reach = Math.min(...[weapon, ...pair.map((item) => item.weapon)].map(reachOf)) - 1;
		let isSeen = isClear(room, hero, target);
		if (this.#charging !== null) {
			let ready = hero.action.kind === "charge" && hero.action.time >= charged.hold;
			if (ready && distance < charged.reach && isSeen) {
				this.#charging = null;
				return { move: to };
			}
			let isLate = this.time > this.#thinks;
			if (distance < 130 && !isLate)
				return { move: distance > 16 ? this.#way(target) : to, [own]: true };
			this.#charging = null;
		}
		if (this.skill.flanks && this.#isCovered(target) && distance < 60) {
			let goal = this.#sideOf(target);
			if (this.tick % 240 <= 150 || this.#isPoised(target))
				return { move: directionTo(hero, goal) };
		}
		if (distance > reach || !isSeen) {
			if (distance < 100 && this.time > this.#thinks && hero.stamina > 60) {
				this.#thinks = this.time + 2;
				if (this.#random.bool(this.#chargeShare)) this.#charging = own;
			}
			let runs = isAwake(target) && distance > 90 && hero.stamina > 80;
			return { move: this.#way(target), run: runs };
		}
		let looks = facingOf(to) === hero.facing || distance < 10;
		let quick = pair.length === 2 ? 0.6 : 1;
		let pace = Math.min(this.skill.taps, Math.round(chain[0]!.time * 60 * quick) + 2);
		let beat = Math.floor(this.tick / pace);
		let isTap = this.tick % pace === 0;
		let isHeavy = isTwoHanded(weapon) && this.#isOpen(target);
		let usesOther =
			(pair.length === 2 && beat % 2 === 1) || (isHeavy && guardHand(progress.gear) === null);
		return { move: to, [usesOther ? otherHand(own) : own]: isTap && looks };
	}

	/**
	 * Keeps away from a foe and shoots at it, drawing for as long as it is worth. It walks with the shot
	 * ready until nothing covers the foe, and out of a doorway unless the foe is already beside it.
	 */
	#shoot(target: Foe, distance: number): Partial<Controls> {
		let { hero, progress } = this.game;
		let own = this.#own;
		let held = heldIn(progress.gear, own)!;
		let weapon = isShooting(held.weapon) ? held.weapon : "bow";
		let shots = SHOTS[weapon].chain;
		let { grows, range, time } = shots[hero.chain[own]] ?? shots[0]!;
		let aim = directionTo(hero, target);
		let isSeen = this.#hasShot(target);
		if (hero.action.kind === "charge") {
			let whole = this.#isAskedToCharge ? time.full + FIRMLY : time.full;
			if (!grows && !this.#isAskedToCharge && !this.#isOpen(target)) whole = time.least;
			let isEnough = hero.action.time >= (distance < 45 && grows ? time.full * 0.4 : whole);
			if (!isSeen) return { aim, move: this.#way(target), [own]: true };
			return { aim, [own]: !isEnough };
		}
		let isLeaving = this.#isInDoorway && distance > 40;
		if (!isSeen || distance > range || isLeaving) return { move: this.#way(target) };
		if (distance < 50 && !this.#isOpen(target)) {
			return { move: this.#wayOut(target), run: hero.stamina > 50 };
		}
		return { aim, [own]: this.#isAskedToCharge || this.tick % 6 < 3 };
	}

	/** Whether an arrow has room to reach a foe, at the height it flies and past the edges of a pillar. */
	#hasShot(target: Foe): boolean {
		let { hero, room } = this.game;
		let aim = directionTo(hero, target);
		return [-4, 4].every((side) => {
			let [x, y] = [-aim.y * side, aim.x * side - SHOT.height];
			let end = { x: target.x + x, y: target.y + y };
			return isInSight(room, { x: hero.x + x, y: hero.y + y }, end);
		});
	}

	/** Whether the character stands between the frames of a door, which stop an arrow. */
	get #isInDoorway(): boolean {
		let { hero, room } = this.game;
		let { columns, rows } = sizeOf(room);
		return hero.x < 26 || hero.x > columns * TILE - 26 || hero.y < 62 || hero.y > rows * TILE - 22;
	}

	/** The way to a foe, around whatever stands between. */
	#way(target: Foe): Vector {
		this.#isOnWay = true;
		return carefulWay(this.game.room, this.game.hero, target);
	}

	/** The way out from a foe, toward the middle of the room when a wall is close. */
	#wayOut(target: Foe): Vector {
		let { hero } = this.game;
		let away = directionTo(target, hero);
		let isCornered = hero.x < 50 || hero.x > 270 || hero.y < 70 || hero.y > 160;
		return isCornered ? directionTo(hero, { x: 160 - away.y * 40, y: 116 + away.x * 40 }) : away;
	}

	/** Whether a foe waits for a blow to answer it, as far as they have noticed. */
	#isPoised(foe: Foe): boolean {
		let { action } = foe;
		if (action.kind !== "act" && action.kind !== "windup") return false;
		if (moveOf(this.game, foe, action.move).kind !== "poise") return false;
		return this.#answerTo(`poise/${foe.id}/${mindOf(foe).attacks}`) !== null;
	}

	/** Whether a foe's shield, or its raised arms, are between it and the character. */
	#isCovered(foe: Foe): boolean {
		let front = FACINGS[foe.facing];
		let away = directionTo(foe, this.game.hero);
		return (isGuarding(foe) || this.#isPoised(foe)) && away.x * front.x + away.y * front.y > 0.3;
	}

	/** A place beside a foe, on the side the character is closer to. */
	#sideOf(foe: Foe): Vector {
		let front = FACINGS[foe.facing];
		let away = directionTo(foe, this.game.hero);
		let side = away.x * -front.y + away.y * front.x >= 0 ? 1 : -1;
		return { x: foe.x - front.y * side * 22, y: foe.y + front.x * side * 22 };
	}

	/** How much a foe is worth going for: the open, the close and the ones a god helps with first, and those behind a shield last. */
	#worth(foe: Foe): number {
		let { hero, progress } = this.game;
		let isHelped = progress.god === "cernunnos" && plightOf(this.game, foe).isHunted;
		let distance = Math.hypot(foe.x - hero.x, foe.y - hero.y);
		let called = (this.#isOffered(foe) ? OPENED : 0) + (this.#isHarassing(foe) ? PROTECTS : 0);
		return (
			distance +
			(isGuarding(foe) ? 50 : 0) -
			(this.#isOpen(foe) ? 40 : 0) -
			(isHelped ? HELPED : 0) -
			called
		);
	}

	/** Whether a foe cannot answer right now. */
	#isOpen(foe: Foe): boolean {
		let { kind } = foe.action;
		let isResting = kind === "stagger" || kind === "rest";
		return isResting || isTired(foe) || isAshes(foe) || this.#isOffered(foe);
	}
}
