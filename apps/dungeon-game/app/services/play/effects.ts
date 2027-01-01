/**
 * What makes a hit feel like one: a short freeze, a shake of the screen, sparks and bits that fly off.
 * Everything here is only for the eye, and the rules never read it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyKind } from "~/app/services/game/allies/kinds/index";
import type { MagicDamageType } from "~/app/services/game/damage";
import type { Game } from "~/app/services/game/engine";
import type { FoeSpecies, GameEvent, GodId, PartKind } from "~/app/services/game/types";
import type { Verdict } from "~/app/services/game/weaknesses";
import type { AllyLook } from "~/resources/art/allies/look";

import { APPEARS } from "~/app/services/game/lords/balance";
import { ALLY_LOOKS } from "~/resources/art/allies/index";
import { LIGHTS } from "~/resources/art/ascension";
import { POTION_COLORS } from "~/resources/art/gear";
import { TONES } from "~/resources/art/tiamat/colors";

import { saidBy, VERDICT_COLORS } from "./verdicts";

/** A small square flying off something. */
interface Bit {
	x: number;
	y: number;
	vx: number;
	vy: number;
	/** How fast it falls. */
	weight: number;
	time: number;
	paint: string;
}

/** A ring that grows and fades. */
interface Ring {
	x: number;
	y: number;
	time: number;
	paint: string;
	/** How far it grows, in units; as far as any other when missing. */
	reach?: number;
	/** Whether rays of light come out of it. */
	hasRays?: boolean;
}

/** How long a ring lasts. */
export const RING_TIME = 0.28;

/** A word over a foe that says how a hit did against what it is. */
interface Word {
	x: number;
	y: number;
	species: FoeSpecies;
	verdict: Verdict;
	time: number;
}

/** How long a word stays. */
export const WORD_TIME = 0.9;

/** What a foe left for somebody of the town, on its way to the character. */
interface Gathered {
	x: number;
	y: number;
	part: PartKind;
	time: number;
}

/** How long what a foe left takes to reach the character, in seconds. */
export const GATHER_TIME = 0.7;

/** What each event does to the eye. */
interface Burst {
	bits?: { count: number; paints: string[]; speed: number; weight?: number };
	ring?: string;
	/** Seconds the fight stands still. */
	freeze?: number;
	/** What makes its ring larger than the others. */
	great?: Pick<Ring, "hasRays" | "reach">;
	/** The color of a second ring, right behind the first. */
	echo?: string;
	/** How many pixels the screen shakes. */
	shake?: number;
	/** Seconds the whole place goes on trembling. */
	tremor?: number;
}

/** Seconds the second ring of a burst comes after the first. */
const ECHO = 0.09;

/**
 * How much the everyday blows of a fight may stop it, in seconds: up to `short` each, `most` saved for a few in
 * a row, and `back` returned every second. A crowd under a storm of spells keeps moving, at nearly its whole pace.
 */
const STANDSTILL = { short: 0.06, most: 0.2, back: 0.1 } as const;

/** How close two words have to be to be about the same foe: about one body. */
const BODY = 12;

/** Pixels the screen moves while the place trembles, which fade in its last second. */
const TREMOR = 5;

const BONE = ["#ece3cd", "#b3a48f", "#ffffff"];
/** What a guard's shield falls apart into: rusted iron, and the skull that was on it. */
const SHARDS = ["#a9a59c", "#77716e", "#4d4750", "#a85a34", "#ece3cd"];
const SPARK = ["#fff6c0", "#ffd35a", "#ffffff"];
const BLOOD = ["#e04838", "#982838", "#f08070"];
const DUST = ["#8f8cab", "#5c587a", "#b8b4d0"];
const WARMTH = ["#fff3b0", "#ffc03c", "#f0702c"];
const FLESH = ["#ffdcc4", "#f04c60", "#ffd870"];
const LIGHT = ["#effeff", "#7de8ff", "#4a8df0"];

/** The gold of the character with the green of whoever fights beside them. */
const COMPANY = ["#fff6c0", "#58e8c0", "#ffd35a", "#ffffff"];

/** A god answering, whether or not there is something to write. */
const PRAYER: Burst = {
	bits: { count: 26, paints: ["#fff6c0", "#f8d050"], speed: 50, weight: -90 },
	ring: "#f8e8a0",
};

/** The dust an animal to ride appears in, and is gone in. */
const PUFF: Burst = { bits: { count: 14, paints: DUST, speed: 55, weight: -10 } };

/** A foe with a name falling, whoever wanted it beaten. */
const NAMED: Burst = {
	bits: { count: 24, paints: [...SPARK, "#ffc648"], speed: 80, weight: -40 },
	ring: "#ffd35a",
};

/** The color of the favor of each god that shows in a fight. */
const FAVORS = Object.fromEntries(
	Object.entries(LIGHTS).map(([god, paints]) => [god, [...paints]]),
) as Record<GodId, string[]>;

const BURSTS: Partial<Record<GameEvent["kind"], Burst>> = {
	hit: { bits: { count: 9, paints: BONE, speed: 130 }, freeze: 0.06, shake: 1 },
	stopped: { bits: { count: 6, paints: SPARK, speed: 110 }, freeze: 0.035 },
	weak: { bits: { count: 12, paints: [VERDICT_COLORS.weak, "#fff6c0", "#ff7a3c"], speed: 150 } },
	resisted: { bits: { count: 5, paints: [VERDICT_COLORS.resists, "#77716e"], speed: 60 } },
	immune: {
		bits: { count: 8, paints: [VERDICT_COLORS.immune, "#e8ecff"], speed: 70, weight: 40 },
		ring: VERDICT_COLORS.immune,
	},
	blocked: { bits: { count: 5, paints: SPARK, speed: 90 }, freeze: 0.04, shake: 1 },
	parried: {
		bits: { count: 14, paints: SPARK, speed: 170 },
		ring: "#fff6c0",
		freeze: 0.13,
		shake: 2,
	},
	broken: { bits: { count: 12, paints: SPARK, speed: 140 }, freeze: 0.08, shake: 3 },
	shattered: {
		bits: { count: 28, paints: SHARDS, speed: 150 },
		ring: "#fff6c0",
		freeze: 0.12,
		shake: 3,
	},
	wounded: { bits: { count: 10, paints: BLOOD, speed: 120 }, freeze: 0.1, shake: 4 },
	fell: { bits: { count: 18, paints: BONE, speed: 150 }, freeze: 0.05, shake: 2 },
	"opened-foe": { bits: { count: 10, paints: COMPANY, speed: 70, weight: 40 }, ring: "#58e8c0" },
	"team-blow": {
		bits: { count: 36, paints: COMPANY, speed: 210 },
		ring: "#fff6c0",
		echo: "#58e8c0",
		great: { reach: 34, hasRays: true },
		freeze: 0.16,
		shake: 5,
	},
	knelt: { bits: { count: 10, paints: DUST, speed: 60 }, ring: "#e04838" },
	"helped-up": { bits: { count: 18, paints: COMPANY, speed: 40, weight: -70 }, ring: "#58e8c0" },
	crystal: { bits: { count: 6, paints: LIGHT, speed: 60, weight: 60 } },
	drank: {
		bits: { count: 8, paints: [POTION_COLORS.potion[0], "#ffe0d8"], speed: 40, weight: -60 },
	},
	prayed: PRAYER,
	heard: PRAYER,
	opened: {
		bits: { count: 20, paints: DUST, speed: 90, weight: 150 },
		ring: "#b8b4d0",
		shake: 2,
	},
	rested: {
		bits: { count: 16, paints: WARMTH, speed: 38, weight: -70 },
		ring: "#ffc03c",
	},
	charged: { ring: "#d6f0ff" },
	linked: { bits: { count: 10, paints: SPARK, speed: 90, weight: -30 }, ring: "#fff6c0" },
	barriered: { bits: { count: 9, paints: SPARK, speed: 120 }, ring: "#ffe090", freeze: 0.03 },
	splintered: {
		bits: { count: 18, paints: ["#f4f0f4", "#b8b0c0", "#78708c"], speed: 170 },
		ring: "#d8f0b0",
		freeze: 0.05,
	},
	deflected: { bits: { count: 12, paints: SPARK, speed: 140 }, ring: "#ffb060", freeze: 0.05 },
	covered: { bits: { count: 10, paints: SPARK, speed: 120 }, ring: "#dce4f0", freeze: 0.05 },
	hardened: { bits: { count: 7, paints: FLESH, speed: 100 }, ring: "#ff9c90" },
	shook: {
		bits: { count: 14, paints: FLESH, speed: 150 },
		ring: "#f04c60",
		great: { reach: 34 },
		freeze: 0.04,
		shake: 2,
	},
	warded: { bits: { count: 8, paints: FAVORS.athena, speed: 80 }, ring: LIGHTS.athena[1] },
	thundered: {
		bits: { count: 16, paints: FAVORS.thor, speed: 150 },
		ring: LIGHTS.thor[0],
		freeze: 0.08,
		shake: 2,
	},
	gilded: {
		bits: { count: 14, paints: ["#fff6c0", "#ffc648", "#b87c28"], speed: 80, weight: -30 },
		ring: "#ffd35a",
	},
	frozen: {
		bits: { count: 12, paints: ["#ffffff", "#b8ecff", "#68b4e8"], speed: 70 },
		ring: "#d8f6ff",
	},
	"heads-rose": {
		bits: { count: 20, paints: TONES.map(([light]) => light), speed: 110, weight: -30 },
		ring: "#ffffff",
	},
	"head-struck": { bits: { count: 7, paints: ["#ffffff"], speed: 100 } },
	rammed: { bits: { count: 9, paints: ["#e8dcc4", "#b09c7c"], speed: 70 } },
	floored: {
		bits: { count: 12, paints: SPARK, speed: 130 },
		ring: "#ffe090",
		freeze: 0.05,
		shake: 1,
	},
	pecked: { bits: { count: 5, paints: ["#1c2038", "#5c6c98"], speed: 60, weight: 60 } },
	guarding: { bits: { count: 12, paints: FAVORS.athena, speed: 90 }, ring: LIGHTS.athena[1] },
	repaid: {
		bits: { count: 12, paints: ["#fffbc8", "#ffd048", "#78c048"], speed: 55, weight: -60 },
		ring: "#ffd048",
	},
	absorbed: {
		bits: { count: 12, paints: ["#ffffff", "#80e0ff", "#3088e0"], speed: 60, weight: -40 },
		ring: "#80e0ff",
	},
	soothed: {
		bits: { count: 9, paints: ["#b0f070", "#58c050", "#ffffff"], speed: 40, weight: -60 },
	},
	poured: { bits: { count: 9, paints: ["#ffa8c8", "#ffd048", "#fffbc8"], speed: 45, weight: -50 } },
	screamed: {
		bits: { count: 14, paints: ["#ffffff", "#ffdc50", "#c98a44"], speed: 150 },
		ring: "#ffdc50",
		shake: 2,
	},
	kindled: {
		bits: { count: 10, paints: ["#ffe870", "#ff9030", "#e04828"], speed: 60, weight: -60 },
	},
	bashed: {
		bits: { count: 14, paints: ["#ffffff", "#f4cf8c", "#d83840"], speed: 150 },
		freeze: 0.06,
		shake: 2,
	},
	stored: { bits: { count: 7, paints: ["#fff0a0", "#a8d8ff", "#4078d8"], speed: 40, weight: -50 } },
	unleashed: {
		bits: { count: 22, paints: ["#fff0a0", "#a8d8ff", "#98948c"], speed: 170 },
		ring: "#a8d8ff",
		freeze: 0.06,
		shake: 3,
	},
	envenomed: {
		bits: { count: 10, paints: ["#d8f098", "#90dc58", "#2c7c40"], speed: 60, weight: -30 },
	},
	feathered: { bits: { count: 6, paints: ["#ffe08c", "#f0b070", "#c07038"], speed: 90 } },
	"shield-thrown": { bits: { count: 8, paints: ["#f4f0ff", "#a860d8", "#ffd850"], speed: 100 } },
	withstood: { bits: { count: 14, paints: ["#ffffff"], speed: 90, weight: -30 } },
	dancing: { bits: { count: 8, paints: ["#ffe070", "#ff9cd0"], speed: 60, weight: -50 } },
	bound: {
		bits: { count: 9, paints: ["#c8f07c", "#5c9c3c", "#2c5428"], speed: 50 },
		ring: "#8cc850",
	},
	escaped: {
		bits: { count: 14, paints: ["#e8dce8", "#a08ca8", "#5c4c68"], speed: 80, weight: -40 },
	},
	veiled: {
		bits: { count: 18, paints: ["#d8f0c8", "#7ca878", "#38503c"], speed: 90, weight: -30 },
		ring: "#d8f0c8",
	},
	coins: {
		bits: { count: 16, paints: ["#fff4c0", "#f4c44c", "#b87c28"], speed: 130, weight: 200 },
	},
	primed: { bits: { count: 8, paints: FAVORS.hermes, speed: 60, weight: -40 } },
	swift: { bits: { count: 14, paints: FAVORS.hermes, speed: 160 }, ring: LIGHTS.hermes[1] },
	flowed: {
		bits: { count: 10, paints: FAVORS.pollux, speed: 45, weight: -110 },
		ring: LIGHTS.pollux[1],
	},
	chilled: { bits: { count: 10, paints: FAVORS.skadi, speed: 120 } },
	slammed: { bits: { count: 12, paints: FAVORS.shu, speed: 170 } },
	rooted: { bits: { count: 8, paints: FAVORS.pachamama, speed: 60 } },
	sprouted: { bits: { count: 12, paints: FAVORS.pachamama, speed: 140 } },
	dawned: { bits: { count: 14, paints: FAVORS.amaterasu, speed: 130 } },
	doomed: { bits: { count: 7, paints: FAVORS.morrigan, speed: 110 } },
	harvested: { bits: { count: 10, paints: FAVORS.hades, speed: 70 } },
	reaped: { bits: { count: 9, paints: FAVORS.ogun, speed: 150 } },
	hunted: { bits: { count: 8, paints: FAVORS.cernunnos, speed: 120 } },
	tempered: { bits: { count: 10, paints: FAVORS.hephaestus, speed: 90 } },
	refreshed: { bits: { count: 8, paints: FAVORS.poseidon, speed: 60, weight: -60 } },
	tricked: { bits: { count: 8, paints: FAVORS.loki, speed: 140 } },
	read: { bits: { count: 12, paints: FAVORS.odin, speed: 160 } },
	stolen: {
		bits: { count: 24, paints: [...SPARK, LIGHTS.hermes[1]], speed: 70, weight: -60 },
		ring: "#ffd35a",
	},
	joined: {
		bits: { count: 18, paints: [...SPARK, "#ffc648"], speed: 60, weight: -60 },
		ring: "#ffd35a",
	},
	lucky: {
		bits: { count: 20, paints: ["#fff6c0", "#ffd35a", "#8ef07c"], speed: 55, weight: -70 },
		ring: "#ffe48a",
		great: { hasRays: true, reach: 26 },
	},
	horde: { tremor: 1.4 },
	"horde-gone": NAMED,
	"king-gone": NAMED,
	"lord-gone": NAMED,
	"circle-lit": { tremor: APPEARS.time },
	"lord-came": { ring: "#ffffff", shake: 3 },
	"tiamat-came": { tremor: 2 },
	"tiamat-moved": { tremor: 0.6 },
	"tiamat-rose": { ring: "#ffffff", shake: 4, tremor: 2.2 },
	"tiamat-slept": { ring: "#ffffff", freeze: 0.1, shake: 2 },
	"tiamat-gone": NAMED,
	"lair-key": NAMED,
	"lair-open": { tremor: 1.6 },
	"call-cut": {
		ring: "#ffe48a",
		freeze: 0.06,
		shake: 2,
		bits: { count: 10, paints: SPARK, speed: 120 },
	},
	answered: { bits: { count: 24, paints: DUST, speed: 70, weight: 150 }, tremor: 2 },
	"rival-met": { ring: "#ff5a48", freeze: 0.18, shake: 3 },
	"rival-beaten": NAMED,
	"wanted-beaten": NAMED,
	"veteran-beaten": NAMED,
	unveiled: {
		bits: { count: 14, paints: ["#c8fff4", "#ff9cd0", "#ffffff"], speed: 70, weight: -30 },
		ring: "#ffb0d8",
	},
	"ally-hit": { bits: { count: 7, paints: BONE, speed: 100 } },
	dodge: { bits: { count: 5, paints: ["#8f96b8", "#b0b8d0"], speed: 40, weight: 20 } },
	mounted: PUFF,
	"mount-startled": PUFF,
	"mount-played": { bits: { count: 8, paints: ["#ff9a88", "#ffe070"], speed: 60, weight: 30 } },
	"mount-reeked": {
		bits: { count: 26, paints: ["#b8e860", "#7cb838", "#e0f8a0"], speed: 70, weight: -24 },
		ring: "#a8d850",
		great: { reach: 34 },
	},
	"mount-bristled": { bits: { count: 6, paints: ["#fff0d0", "#6c4844"], speed: 60 } },
	"mount-bumped": { bits: { count: 9, paints: DUST, speed: 80 }, shake: 1 },
	"mount-pricked": { bits: { count: 6, paints: ["#fff0d0", "#ffffff"], speed: 90 } },
	dismounted: PUFF,
	"mount-fled": { ...PUFF, shake: 1 },
	"mount-hurt": { bits: { count: 6, paints: ["#e84838", "#ff9a88"], speed: 60, weight: 60 } },
};

/** What flies off an ally at a hit, when it is not bone. */
function bitsOf(kind: AllyKind): ReadonlyArray<string> | null {
	let look: AllyLook = ALLY_LOOKS[kind];
	return look.bits ?? null;
}

/** What flies off whoever drinks: the color of what was in the bottle, and its light. */
function sipOf({ kind, potion }: GameEvent): ReadonlyArray<string> | null {
	if (kind !== "drank" || potion === undefined || potion === "potion") return null;
	return [POTION_COLORS[potion][0], "#ffffff"];
}

/** What flies off whoever one of the heads of light strikes: the color of that head. */
function colorOf({ color }: GameEvent): ReadonlyArray<string> | null {
	return color === undefined ? null : TONES[color]!.slice(0, 2);
}

/** The light and the color of each element when a piece resists it. */
const ELEMENT_PAINTS: Readonly<Record<MagicDamageType, readonly [string, string]>> = {
	fire: ["#ffb030", "#f06818"],
	ice: ["#ffffff", "#98e0ff"],
	lightning: ["#ffe848", "#a8a4ff"],
	wind: ["#f8fff4", "#40b890"],
	earth: ["#f0d8a0", "#c89c60"],
	light: ["#fffff0", "#ffe07c"],
	darkness: ["#c890ff", "#78e858"],
	water: ["#b8f0d0", "#28b8b0"],
	energy: ["#ffffff", "#ff9cd0"],
};

/** What flies off the character as a piece resists an element: the colors of that element. */
function resistedOf({ damage, kind }: GameEvent): ReadonlyArray<string> | null {
	return kind !== "withstood" || damage === undefined ? null : ELEMENT_PAINTS[damage];
}

/** Whether an event is the everyday doing of a companion, which moves nothing but its own sparks. */
function isOfCompanion({ kind, who }: GameEvent): boolean {
	return who !== undefined && kind !== "team-blow";
}

/** The effects on screen. */
export class Effects {
	bits: Bit[] = [];
	rings: Ring[] = [];
	words: Word[] = [];
	gathered: Gathered[] = [];
	/** Seconds the fight still has to stand still. */
	freeze = 0;
	/** Seconds the everyday blows can still stop the fight for. */
	#standstill: number = STANDSTILL.most;
	/** Pixels the screen shakes right now. */
	shake = 0;
	/** Seconds the place still trembles. */
	#tremor = 0;
	/** Time left with the stamina bar in red, after trying to act without any. */
	tired = 0;
	/** Whether the player's system asks for less motion, which leaves out shakes and freezes. */
	calm = false;

	/** Starts the effects of what just happened. */
	react(events: GameEvent[]): void {
		for (let event of events) {
			if (event.kind === "tired") this.tired = 0.4;
			this.#say(event);
			let goal = event.kind === "gathered" ? event.request?.goal : undefined;
			if (goal?.kind === "bring") {
				this.gathered.push({ x: event.x, y: event.y, part: goal.part, time: 0 });
			}
			let burst = BURSTS[event.kind];
			if (burst === undefined) continue;
			if (!this.calm && event.ally === undefined && !isOfCompanion(event)) {
				this.#stop(burst.freeze ?? 0);
				this.shake = Math.max(this.shake, burst.shake ?? 0);
				this.#tremor = Math.max(this.#tremor, burst.tremor ?? 0);
			}
			let y = event.y - 9;
			if (burst.ring !== undefined) {
				this.rings.push({ x: event.x, y, time: 0, paint: burst.ring, ...burst.great });
			}
			if (burst.echo !== undefined) {
				this.rings.push({
					x: event.x,
					y,
					time: -ECHO,
					paint: burst.echo,
					reach: burst.great?.reach,
				});
			}
			let { count, paints, speed, weight = 260 } = burst.bits ?? { count: 0, paints: [], speed: 0 };
			let own =
				event.kind === "ally-hit" && event.ally
					? bitsOf(event.ally)
					: (sipOf(event) ?? colorOf(event) ?? resistedOf(event));
			for (let index = 0; index < count; index++) {
				let angle = Math.random() * Math.PI * 2;
				let pace = speed * (0.3 + Math.random() * 0.7);
				this.bits.push({
					x: event.x,
					y,
					vx: Math.cos(angle) * pace,
					vy: Math.sin(angle) * pace - speed * 0.3,
					weight,
					time: 0.25 + Math.random() * 0.3,
					paint: (own ?? paints)[index % (own ?? paints).length]!,
				});
			}
		}
	}

	/** Stops the fight for a blow. A great one always does, and an everyday one while there is time left for it. */
	#stop(seconds: number): void {
		let longer = seconds - this.freeze;
		if (longer <= 0) return;
		if (seconds <= STANDSTILL.short) {
			if (longer > this.#standstill) return;
			this.#standstill -= longer;
		}
		this.freeze = seconds;
	}

	/** Puts the word of a verdict over its foe, in the place of the one it had. */
	#say(event: GameEvent): void {
		let verdict = saidBy(event);
		let { species, x, y } = event;
		if (verdict === null || species === undefined) return;
		this.words = this.words.filter((word) => Math.hypot(word.x - x, word.y - y) > BODY);
		this.words.push({ x, y, species, verdict, time: 0 });
	}

	/** Moves everything, and forgets what has ended. Effects never cross into another room. */
	step(game: Game, seconds: number): void {
		this.#standstill = Math.min(STANDSTILL.most, this.#standstill + STANDSTILL.back * seconds);
		if (game.travel !== null) {
			this.bits = [];
			this.rings = [];
			this.words = [];
			this.gathered = [];
		}
		this.#tremor = Math.max(0, this.#tremor - seconds);
		this.shake = Math.max(TREMOR * Math.min(1, this.#tremor), this.shake - seconds * 18);
		this.tired = Math.max(0, this.tired - seconds);
		for (let bit of this.bits) {
			bit.time -= seconds;
			bit.x += bit.vx * seconds;
			bit.y += bit.vy * seconds;
			bit.vy += bit.weight * seconds;
		}
		this.bits = this.bits.filter((bit) => bit.time > 0);
		for (let word of this.words) word.time += seconds;
		this.words = this.words.filter((word) => word.time < WORD_TIME);
		for (let one of this.gathered) one.time += seconds;
		this.gathered = this.gathered.filter((one) => one.time < GATHER_TIME);
		for (let ring of this.rings) ring.time += seconds;
		this.rings = this.rings.filter((ring) => ring.time < RING_TIME);
	}
}
