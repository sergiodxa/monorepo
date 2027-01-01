/**
 * What each thing that happens in the game sounds like, and how loud: by the weapon that struck, by
 * the foe that attacked, by the ground underfoot, and softer the farther from the character it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DamageType } from "~/app/services/game/damage";
import type { Game } from "~/app/services/game/engine";
import type { SpellElement, SpellId } from "~/app/services/game/magic/spells";
import type {
	Foe,
	GameEvent,
	GodId,
	Hero,
	PersonId,
	PotionKind,
	Vector,
	Rarity,
} from "~/app/services/game/types";

import { ALLIES } from "~/app/services/game/allies/kinds/index";
import { isCompanion } from "~/app/services/game/companions/cast";
import { styleFor } from "~/app/services/game/companions/forerunner";
import { TILE } from "~/app/services/game/floor";
import { isBoss } from "~/app/services/game/foes/bosses";
import { weaponIn } from "~/app/services/game/gear";
import { HANDS, isEquipment } from "~/app/services/game/items";
import { isLord } from "~/app/services/game/lords/kinds";
import { SPELLBOOK } from "~/app/services/game/magic/spells";
import { TIAMAT_HEADS } from "~/app/services/game/tiamat/kinds";
import { TOWN_GROUND } from "~/app/services/game/town";
import { hasPair } from "~/app/services/game/weapons/hands";
import { isShooting, MOVES, SHOTS } from "~/app/services/game/weapons/moves";
import { groundAt } from "~/app/services/game/world/conditions";

import type { Striking } from "./sound-voices";
import type { SoundName } from "./sounds";

import { NEWS_SOUNDS } from "./growth-words";
import {
	attackOf,
	bossSoundOf,
	hasOwnVoice,
	shotOf,
	strikeOf,
	swingOf,
	warningOf,
} from "./sound-voices";

/** A sound and its volume, from 0 to 1. */
export type Sound = readonly [SoundName, number];

/** The sound of each event that is always the same, with its volume. */
const EVENT_SOUNDS: Readonly<Partial<Record<GameEvent["kind"], Sound>>> = {
	step: ["step", 0.25],
	charged: ["ready", 0.4],
	flash: ["link-open", 0.6],
	linked: ["link-taken", 0.55],
	dodge: ["swing", 0.25],
	mounted: ["equip", 0.4],
	dismounted: ["step", 0.4],
	"mount-fled": ["invisibility-impact", 0.5],
	"mount-back": ["ready", 0.5],
	"mount-found": ["ready", 0.6],
	"mount-startled": ["swing", 0.2],
	"mount-played": ["ready", 0.25],
	"mount-reeked": ["skunk-puff", 0.6],
	"mount-aimed": ["step", 0.6],
	"mount-bristled": ["spikes", 0.2],
	"mount-bumped": ["block", 0.3],
	"mount-pricked": ["spikes", 0.25],
	"mount-opened": ["ready", 0.3],
	"mount-away": ["swing", 0.3],
	"mount-chosen": ["ready", 0.6],
	"mount-same": ["step", 0.4],
	"mount-tired": ["tired", 0.4],
	hit: ["hit", 0.6],
	stopped: ["armor", 0.5],
	weak: ["weak", 0.45],
	resisted: ["resisted", 0.45],
	immune: ["immune", 0.5],
	blocked: ["block", 0.5],
	parried: ["parry", 0.7],
	broken: ["break", 0.7],
	shattered: ["shatter", 0.8],
	wounded: ["wound", 0.8],
	tired: ["tired", 0.5],
	noticed: ["noticed", 0.8],
	"spots-known": ["commission", 0.5],
	fell: ["fall", 0.6],
	mauled: ["hit", 0.4],
	eaten: ["fall", 0.45],
	crystal: ["crystal", 0.5],
	drank: ["drink", 0.5],
	bag: ["crystal", 0.6],
	slept: ["rest", 0.5],
	prayed: ["prayer", 0.6],
	heard: ["prayer", 0.6],
	travelled: ["door", 0.6],
	door: ["house-door", 0.6],
	closed: ["locked-door", 0.6],
	beheld: ["talk", 0.4],
	alms: ["equip", 0.5],
	registered: ["buy", 0.6],
	talked: ["talk", 0.4],
	returned: ["crystal", 0.6],
	counter: ["talk", 0.4],
	worn: ["worn", 0.6],
	lost: ["ruined", 0.7],
	swapped: ["cursor", 0.4],
	recalling: ["stone-wake", 0.6],
	interrupted: ["stone-cut", 0.6],
	recalled: ["stone-return", 0.6],
	fallen: ["defeat", 0.6],
	arrived: ["arrive", 0.5],
	dressed: ["equip", 0.6],
	"left-behind": ["refuse", 0.5],
	opened: ["open", 0.6],
	rested: ["rest-camp", 0.5],
	saved: ["prayer", 0.7],
	chosen: ["prayer", 0.7],
	"job-ready": ["ready", 0.6],
	"job-failed": ["refuse", 0.5],
	unlocked: ["chest", 0.6],
	golden: ["golden-found", 0.7],
	full: ["refuse", 0.4],
	whirled: ["sling-whirl", 0.45],
	caught: ["chakram-catch", 0.5],
	crumbled: ["pillar-break", 0.7],
	emerged: ["eel-attack", 0.5],
	hid: ["eel-signal", 0.4],
	yielded: ["yield", 0.7],
	shut: ["door-seal", 0.6],
	unshut: ["door-unseal", 0.6],
	trophy: ["loot-legendary", 0.7],
	"set-piece": ["loot-legendary", 0.7],
	bound: ["block", 0.3],
	escaped: ["invisibility-impact", 0.5],
	veiled: ["invisibility-impact", 0.4],
	guarded: ["locked-door", 0.6],
	sheltered: ["rest-camp", 0.6],
	searched: ["equip", 0.5],
	risen: ["wight-signal", 0.7],
	answered: ["tremor", 1],
	horde: ["horde-rises", 0.9],
	"horde-came": ["horde-digs", 0.4],
	"horde-gone": ["named-fell", 0.7],
	"king-gone": ["named-fell", 0.7],
	"lord-gone": ["named-fell", 0.7],
	"tiamat-came": ["tiamat-roar", 0.9],
	"tiamat-moved": ["tiamat-moves", 0.7],
	"tiamat-rose": ["tiamat-phase", 0.9],
	"tiamat-clawed": ["tiamat-claws", 0.7],
	"tiamat-slept": ["tiamat-sleeps", 0.8],
	"tiamat-gone": ["named-fell", 0.7],
	"lair-key": ["loot-legendary", 0.7],
	"seal-lit": ["prayer", 0.6],
	"lair-shut": ["locked-door", 0.6],
	"lair-open": ["door-unseal", 0.8],
	"call-cut": ["stone-cut", 0.8],
	blessed: ["prayer", 0.7],
	warded: ["block", 0.35],
	thundered: ["spark-impact", 0.6],
	gilded: ["ready", 0.5],
	frozen: ["stone-cut", 0.35],
	pecked: ["harpy-attack", 0.2],
	"heads-rose": ["light-heads", 0.55],
	rammed: ["swing", 0.5],
	floored: ["block", 0.6],
	guarding: ["block", 0.45],
	repaid: ["ready", 0.35],
	absorbed: ["drink", 0.3],
	soothed: ["drink", 0.25],
	poured: ["ready", 0.3],
	screamed: ["shield-scream", 0.8],
	kindled: ["shield-ring", 0.4],
	bashed: ["shield-bash", 0.7],
	stored: ["shield-store", 0.5],
	unleashed: ["shield-release", 0.8],
	envenomed: ["shield-venom", 0.45],
	feathered: ["shield-feathers", 0.5],
	"shield-thrown": ["swing-chakram", 0.6],
	withstood: ["ready", 0.3],
	dancing: ["parry-short", 0.35],
	coins: ["crystal", 0.5],
	primed: ["ready", 0.35],
	swift: ["parry-short", 0.5],
	flowed: ["drink", 0.3],
	chilled: ["shard-impact", 0.5],
	slammed: ["shard-impact", 0.6],
	rooted: ["block", 0.3],
	sprouted: ["shard-impact", 0.4],
	dawned: ["ready", 0.6],
	doomed: ["parry-short", 0.3],
	harvested: ["drink", 0.45],
	reaped: ["parry-short", 0.35],
	hunted: ["parry-short", 0.3],
	read: ["parry-short", 0.4],
	tricked: ["parry-short", 0.3],
	tempered: ["parry-short", 0.3],
	refreshed: ["parry-short", 0.25],
	stolen: ["chest", 0.7],
	refused: ["refuse", 0.5],
	joined: ["prayer", 0.5],
	lucky: ["prayer", 0.35],
	"rival-met": ["minotaur-roar", 0.5],
	"rival-beaten": ["named-fell", 0.7],
	"wanted-beaten": ["named-fell", 0.7],
	"veteran-beaten": ["named-fell", 0.7],
	"request-answered": ["accept", 0.5],
	"request-done": ["ready", 0.6],
	gathered: ["ready", 0.25],
	"request-paid": ["chest", 0.6],
	"other-met": ["company-joined", 0.4],
	"other-thanked": ["ready", 0.5],
	"other-home": ["chest", 0.6],
	"request-failed": ["refuse", 0.5],
	feasted: ["drink", 0.5],
	keepsake: ["ready", 0.6],
	"keepsakes-whole": ["chest", 0.6],
	"place-planned": ["ready", 0.6],
	"place-opened": ["accept", 0.5],
	dined: ["drink", 0.5],
	unveiled: ["invisibility-impact", 0.5],
	"ally-hit": ["wound", 0.3],
	"ally-fell": ["shatter", 0.45],
	"ally-back": ["ready", 0.25],
	deflected: ["floating-shield-impact", 0.6],
	covered: ["living-armor-impact", 0.45],
	tended: ["ready", 0.6],
	barriered: ["barrier-impact", 0.7],
	splintered: ["medusa-gaze-impact", 0.7],
	hardened: ["hard-skin-impact", 0.5],
	shook: ["frenzy-impact", 0.6],
	burst: ["fireball-impact", 0.6],
	"companion-signal": ["ready", 0.45],
	"companion-joined": ["company-joined", 0.5],
	"opened-foe": ["company-opening", 0.6],
	"team-blow": ["team-blow", 0.8],
	knelt: ["company-knelt", 0.7],
	"helped-up": ["company-helped", 0.6],
	"companion-left": ["company-left", 0.4],
	"trust-grew": ["trust-grew", 0.6],
};

/** The sound of a step on each ground of the town. A dirt path sounds as the dungeon's floor does. */
const STEP_SOUNDS: Readonly<Partial<Record<string, Sound>>> = {
	",": ["step-grass", 0.4],
	f: ["step-grass", 0.4],
	".": ["step-stone", 0.4],
};

/** The events that happen where a foe is; the rest are the character's, always heard in full. */
const AWAY: ReadonlySet<GameEvent["kind"]> = new Set<GameEvent["kind"]>([
	"swing",
	"shot",
	"dodge",
	"hit",
	"stopped",
	"weak",
	"resisted",
	"immune",
	"blocked",
	"broken",
	"shattered",
	"noticed",
	"fell",
	"mauled",
	"eaten",
	"drank",
	"called",
	"emerged",
	"horde-came",
	"hid",
	"slam",
	"burst",
	"crumbled",
	"thundered",
	"gilded",
	"frozen",
	"pecked",
	"head-struck",
	"floored",
	"dancing",
	"coins",
	"bound",
	"set-piece",
	"slammed",
	"sprouted",
	"dawned",
	"doomed",
	"harvested",
	"reaped",
	"hunted",
	"read",
	"tricked",
	"tempered",
	"refreshed",
	"chilled",
	"ally-sent",
	"ally-ready",
	"ally-swing",
	"ally-cast",
	"ally-dart",
	"ally-hit",
	"companion-signal",
	"ally-slam",
	"ally-leap",
	"ally-turned",
	"ally-flash",
	"ally-step",
	"ally-mended",
	"ally-fell",
	"covered",
	"shook",
	"opened-foe",
]);

/**
 * How distance softens a sound, in pixels from the character: whole up to `near`, and at its `least`
 * from `far` on, which is still enough to tell that something is there.
 */
const EARSHOT = { near: 72, far: 300, least: 0.25 } as const;

/** How close to a foe something has to happen to be its doing: about one body. */
const BODY = 24;

/** How much of its volume a sound keeps at a point, from the character's ears. */
export function nearness(hero: Vector, { x, y }: Vector): number {
	let distance = Math.hypot(x - hero.x, y - hero.y);
	let share = (distance - EARSHOT.near) / (EARSHOT.far - EARSHOT.near);
	return 1 - Math.min(1, Math.max(0, share)) * (1 - EARSHOT.least);
}

/** The foe closest to a point, of those that pass a test, up to a body away. */
function foeAt(
	{ x, y }: Vector,
	foes: ReadonlyArray<Foe>,
	test: (foe: Foe) => boolean,
): Foe | null {
	let found: Foe | null = null;
	let closest = BODY;
	for (let foe of foes) {
		let distance = Math.hypot(foe.x - x, foe.y - y);
		if (distance > closest || !test(foe)) continue;
		closest = distance;
		found = foe;
	}
	return found;
}

/** Whether a foe is in the middle of an attack. */
function isAttacking({ action }: Foe): boolean {
	return action.kind === "charge" || action.kind === "act" || action.kind === "windup";
}

/** Whether a hit is the last one of its weapon's chain. A weapon with a single hit has no last one. */
function isLastHit({ isHeavy, step, weapon }: Hero["action"] & { kind: "swing" }): boolean {
	let way: "chain" | "heavy" = isHeavy ? "heavy" : "chain";
	let hits = isShooting(weapon) ? SHOTS[weapon][way] : (MOVES[weapon][way] ?? MOVES[weapon].chain);
	return hits.length > 1 && step >= hits.length - 1;
}

/** The sound of an attack let go: the foe's that is attacking there, or the character's weapon. */
function swingAt(event: GameEvent, { hero, room }: Game): Sound {
	let foe = foeAt(event, room.foes, isAttacking);
	let { action } = hero;
	if (action.kind === "swing") {
		let reach = Math.hypot(hero.x - event.x, hero.y - event.y);
		if (foe === null || reach <= Math.hypot(foe.x - event.x, foe.y - event.y)) {
			return [swingOf(action.weapon), 0.5];
		}
	}
	return foe === null ? ["swing", 0.5] : [attackOf(foe.species), 0.5];
}

/**
 * The sound of a hit that wounds a foe, by what the character is striking with. With no swing, it is the
 * shot of what they hold that arrived; anything else that hurts sounds like a plain hit.
 */
function hitOf({ hero: { action }, progress }: Game): Sound {
	if (action.kind === "swing") return [strikeOf(action.weapon, isLastHit(action)), 0.6];
	if (action.kind === "spin") return [strikeOf(action.weapon, true), 0.7];
	let shooter = HANDS.map((hand) => weaponIn(progress.gear, hand)?.weapon).find(
		(weapon) => weapon !== undefined && isShooting(weapon),
	);
	return [shooter === undefined ? "hit" : strikeOf(shooter, false), 0.6];
}

/** The sound of getting a shot ready and of letting it go, by what shoots it. */
function shootingSound({ kind }: GameEvent, { hero: { action } }: Game): Sound {
	let weapon: Striking = "weapon" in action ? action.weapon : "bow";
	if (kind === "loosed") return [swingOf(weapon), 0.6];
	if (weapon === "sling") return ["sling-whirl", 0.4];
	return weapon === "chakram" ? ["chakram-ready", 0.4] : ["bow-draw", 0.5];
}

/** The sound of a charged attack let go, which only the long sword turns into a whole circle. */
function spinOf({ hero: { action } }: Game): Sound {
	let weapon: Striking = action.kind === "spin" ? action.weapon : "long-sword";
	return weapon === "long-sword" ? ["spin", 0.7] : [swingOf(weapon), 0.8];
}

/** The sound of a step, by the ground it lands on. */
function stepOn(event: GameEvent, { place, room }: Game): Sound | undefined {
	if (place === "town") {
		let ground = TOWN_GROUND[Math.floor(event.y / TILE)]?.[Math.floor(event.x / TILE)] ?? "";
		return STEP_SOUNDS[ground] ?? EVENT_SOUNDS.step;
	}
	return groundAt(room, event) === "~" ? ["step-water", 0.4] : EVENT_SOUNDS.step;
}

/** The sound of one that goes under the floor or comes out of it. Water splashes for the species of the ruins. */
function divingSound({ kind }: GameEvent, foe: Foe | null): Sound | undefined {
	if (foe === null || !hasOwnVoice(foe.species)) return EVENT_SOUNDS[kind];
	return kind === "emerged" ? [attackOf(foe.species), 0.5] : undefined;
}

/** The sound of what a foe does, for the events that depend on who it is. */
function foeSound(event: GameEvent, foe: Foe | null): Sound | undefined {
	if (event.kind === "shot") return [foe === null ? "shot" : shotOf(foe.species), 0.45];
	if (event.kind === "slam") return [foe === null ? "golem-attack" : attackOf(foe.species), 0.6];
	if (foe === null) return EVENT_SOUNDS[event.kind];
	if (event.kind === "called") return [warningOf(foe.species) ?? "noticed", 0.8];
	if (event.kind === "roared") return [bossSoundOf(foe.species, "phase") ?? "ready", 0.8];
	return EVENT_SOUNDS[event.kind];
}

/** The sound of a foe that notices the character or falls, which for a boss is a roar of its own. */
function lifeSound({ kind, species }: GameEvent): Sound | undefined {
	let moment: "fall" | "roar" = kind === "fell" ? "fall" : "roar";
	let roar = species === undefined ? null : bossSoundOf(species, moment);
	return roar === null ? EVENT_SOUNDS[kind] : [roar, 0.8];
}

/** The sound of a lord on its way out of its circle: its call when the circle is touched, and its roar once it is out. */
function lordSound({ kind, species }: GameEvent): Sound | undefined {
	if (species === undefined || !isLord(species)) return undefined;
	return [`${species}-${kind === "circle-lit" ? "call" : "roar"}`, 0.8];
}

/** The spell a mage among the companions sounds like, by the element of their god. */
function spellLike(damage: DamageType): SpellId {
	if (damage === "wind") return "gust";
	return damage === "light" ? "ray-of-light" : "venom-dart";
}

/** The sound of what a companion does with their own weapon; only their attacks and their shots are heard. */
function companionSound(
	kind: GameEvent["kind"],
	{ who, god }: { who: PersonId; god: GodId | null },
): Sound | undefined {
	if (!isCompanion(who)) return undefined;
	let { damage, weapon, way } = styleFor(who, god);
	if (kind === "ally-dart" && way === "mage") return [`${spellLike(damage)}-impact`, 0.3];
	if (kind === "ally-cast") {
		if (weapon !== "axe" && isShooting(weapon)) return [swingOf(weapon), 0.35];
		return way === "mage" ? [`${spellLike(damage)}-flight`, 0.35] : ["swing", 0.3];
	}
	if (kind === "ally-slam") return ["golem-attack", 0.35];
	if (kind !== "ally-swing") return undefined;
	return [swingOf(weapon === "axe" ? "short-sword" : weapon), 0.35];
}

/** The sound of what an ally does: a rattle before it strikes, a louder one as it takes an order, and its own strike. */
function allySound({ ally, kind, who }: GameEvent, god: GodId | null): Sound | undefined {
	if (who !== undefined) return companionSound(kind, { who, god });
	if (ally === undefined) return undefined;
	let { spell } = ALLIES[ally];
	if (kind === "ally-mended") return ["ready", 0.6];
	if (kind === "ally-sent") return [`${spell}-flight`, 0.6];
	if (kind === "ally-step") return ["echo-wave-flight", 0.5];
	if (["ally-ready", "ally-leap", "ally-turned"].includes(kind)) return [`${spell}-flight`, 0.3];
	if (kind === "ally-slam" || kind === "ally-flash") return [`${spell}-impact`, 0.6];
	return [`${spell}-impact`, kind === "ally-dart" ? 0.35 : 0.45];
}

/** The sound of the end of an ally: whoever is not of bone or stone has one of their own. */
const FALLS: Readonly<Partial<Record<SpellElement, Sound>>> = { nature: ["nature-falls", 0.5] };

/** The sound of an ally that falls, by the branch of the spell that called it. */
function fallOf({ ally, kind }: GameEvent): Sound | undefined {
	let own = ally === undefined ? undefined : FALLS[SPELLBOOK[ALLIES[ally].spell].element];
	return own ?? EVENT_SOUNDS[kind];
}

/** The sound at the end of a drink, by what was in the bottle. */
const SIP_SOUNDS: Readonly<Record<PotionKind, Sound>> = {
	potion: ["drink", 0.5],
	mana: ["drink-mana", 0.5],
	stamina: ["drink-stamina", 0.5],
};

/** The sound of a piece the character takes, more solemn the rarer it is. */
const LOOT_SOUNDS: Readonly<Record<Rarity, SoundName>> = {
	common: "loot-common",
	uncommon: "loot-uncommon",
	rare: "loot-rare",
	epic: "loot-epic",
	legendary: "loot-legendary",
	mythic: "loot-mythic",
	trophy: "loot-legendary",
	set: "loot-mythic",
};

/** The sound of an event as it is next to it. */
function soundAt(event: GameEvent, game: Game): Sound | undefined {
	let { gear } = game.progress;
	switch (event.kind) {
		case "step":
			return stepOn(event, game);
		case "swing":
			return swingAt(event, game);
		case "hit":
			return event.ally === undefined && event.who === undefined ? hitOf(game) : ["hit", 0.35];
		case "dummy":
			return hitOf(game);
		case "drawn":
		case "loosed":
			return shootingSound(event, game);
		case "drank":
			return SIP_SOUNDS[event.potion ?? "potion"];
		case "ally-sent":
		case "ally-ready":
		case "ally-swing":
		case "ally-cast":
		case "ally-dart":
		case "ally-slam":
		case "ally-leap":
		case "ally-turned":
		case "ally-flash":
		case "ally-step":
		case "ally-mended":
			return allySound(event, game.progress.god);
		case "ally-fell":
			return fallOf(event);
		case "spin":
			return spinOf(game);
		case "parried":
			return hasPair(gear) ? ["parry-short", 0.7] : EVENT_SOUNDS.parried;
		case "looted": {
			let { item } = event;
			let rarity = item === undefined || !isEquipment(item) ? "common" : item.rarity;
			return [LOOT_SOUNDS[rarity], 0.6];
		}
		case "fell":
		case "noticed":
			return lifeSound(event);
		case "head-struck":
			return [`${TIAMAT_HEADS[event.color ?? 0]!}-attack`, 0.22];
		case "tiamat-slept":
			return game.room.tiamat?.stage === "falls" ? ["tiamat-fall", 0.9] : EVENT_SOUNDS[event.kind];
		case "circle-lit":
		case "lord-came":
			return lordSound(event);
		case "emerged":
		case "hid":
			return divingSound(
				event,
				foeAt(event, game.room.foes, () => true),
			);
		case "shot":
		case "slam":
		case "called":
		case "roared":
			return foeSound(
				event,
				foeAt(event, game.room.foes, () => true),
			);
		default:
			return EVENT_SOUNDS[event.kind];
	}
}

/** The sound of an event from where the character is, or undefined for a silent one. */
export function soundOf(event: GameEvent, game: Game): Sound | undefined {
	if (event.news !== undefined) return NEWS_SOUNDS[event.news.kind];
	let sound = soundAt(event, game);
	if (sound === undefined || !AWAY.has(event.kind)) return sound;
	let isGreat =
		event.species === undefined
			? foeAt(event, game.room.foes, ({ species }) => isBoss(species)) !== null
			: isBoss(event.species);
	let [name, volume] = sound;
	return isGreat ? sound : [name, volume * nearness(game.hero, event)];
}
