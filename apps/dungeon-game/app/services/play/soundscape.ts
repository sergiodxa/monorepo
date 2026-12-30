/**
 * Listens to the game and gives it its sounds. Besides what the rules announce, it hears what only
 * shows: a foe about to attack, a boss out of breath, spikes that rise, a spell in the air. It also
 * tells the player which sounds the place will need, so they are ready before they are heard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { SpellEvent, SpellField, SpellZone } from "~/app/services/game/magic/field";
import type { SpellId } from "~/app/services/game/magic/spells";
import type { Foe, FoeSpecies, GameEvent, Room, Vector } from "~/app/services/game/types";
import type { SpikeState } from "~/app/services/game/world/traps";

import { isLair, TILE } from "~/app/services/game/floor";
import { isTired } from "~/app/services/game/foes";
import { isGuard } from "~/app/services/game/foes/bosses";
import { partyOf } from "~/app/services/game/foes/guards";
import { HANDS } from "~/app/services/game/items";
import { isCalling } from "~/app/services/game/kings/court";
import { isLit } from "~/app/services/game/magic/branches/runes/craft";
import { SPELLBOOK } from "~/app/services/game/magic/spells";
import { hasPair, heldIn } from "~/app/services/game/weapons/hands";
import { spikesAt } from "~/app/services/game/world/traps";

import type { Sound } from "./event-sounds";
import type { SoundPlayer } from "./sound-player";
import type { SoundName } from "./sounds";

import { detailsOfAir } from "./air/airs";
import { fellowsOf } from "./company-view";
import { nearness, soundOf } from "./event-sounds";
import { detailSounds, hearDetail } from "./render/styles/draw";
import { bossSoundOf, callOf, soundsOfSpecies, soundsOfWeapon, warningOf } from "./sound-voices";
import { SOUND_SETS } from "./sounds";

/** The magic of a playthrough, as far as it can be heard. */
export interface Spellcraft {
	/** What happened to spells since the last frame. */
	events: ReadonlyArray<SpellEvent>;
	/** What spells left moving through the room. */
	field: Pick<SpellField, "bolts" | "falls" | "storms" | "zones">;
	/** The spells the character knows, whose sounds are kept ready. */
	known: ReadonlyArray<SpellId>;
}

/** Frames between two looks at which sounds the place needs, when nothing happens. */
const LOOK_EVERY = 30;

/** Milliseconds between two turns of the sound of a spell that lasts. */
const FLIGHT_EVERY = 1100;

/** What any floor can need besides its foes. */
const FLOOR_SOUNDS: ReadonlyArray<SoundName> = [
	"door-seal",
	"door-unseal",
	"tremor",
	"chest",
	"loot-common",
	"loot-uncommon",
	"loot-rare",
	"loot-epic",
	"loot-legendary",
	"loot-mythic",
	"named-fell",
	"eel-signal",
	"eel-attack",
	"golem-attack",
	"equip",
	"poison",
	"burn",
	"slow",
	"step-water",
	"spikes",
	"letter",
	"level-up",
	"farewell",
];

/** What the town and its houses can need. */
const TOWN_SOUNDS: ReadonlyArray<SoundName> = ["level-up", "equip", "letter", "commission"];

/** What a trip with somebody can need. */
const COMPANY_SOUNDS: ReadonlyArray<SoundName> = [
	"team-blow",
	"company-opening",
	"company-knelt",
	"company-helped",
	"company-joined",
	"company-left",
	"trust-grew",
];

/** The sounds of the character's weapons, one after another. */
function weaponSounds({ progress: { gear } }: Game): SoundName[] {
	let names = HANDS.flatMap((hand) => {
		let held = heldIn(gear, hand);
		return held === null ? [] : soundsOfWeapon(held.weapon);
	});
	return hasPair(gear) ? [...names, "parry-short"] : names;
}

/** The bosses that break the pillars of their room. */
const BREAKERS: ReadonlySet<FoeSpecies> = new Set<FoeSpecies>(["minotaur", "nidhogg"]);

/** The sounds of whoever is in a room, and of those a boss can call to it. */
function roomSounds(room: Room): SoundName[] {
	let { foes, world } = room;
	let present = foes.map((foe) => foe.species);
	let species = [...present, ...present.filter(isGuard).flatMap(partyOf)];
	let names = [...new Set(species)].flatMap(soundsOfSpecies);
	if (species.some((one) => BREAKERS.has(one))) names.push("pillar-break");
	if (world?.kind === "threshold") names.push("great-door");
	if (isLair(room)) names.push(...SOUND_SETS.tiamat);
	names.push(...detailSounds(room));
	return names;
}

/**
 * Every sound a place can need besides the everyday ones, the soonest first: the weapons, this room's
 * foes, those of the rest of the floor, the spells and the place itself.
 */
export function soundsFor(game: Game, spells: ReadonlyArray<SpellId> = []): SoundName[] {
	let isBelow = game.place === "floor";
	let magic: SoundName[] = spells.flatMap((spell): SoundName[] => [
		`${spell}-cast`,
		`${spell}-flight`,
		`${spell}-impact`,
	]);
	if (magic.length > 0) magic.push("chant", "no-mana");
	let hasCompany = game.progress.company.hired.length > 0 || fellowsOf(game).length > 0;
	return [
		...weaponSounds(game),
		...(isBelow ? [game.room, ...game.rooms].flatMap(roomSounds) : []),
		...magic,
		...(isBelow ? FLOOR_SOUNDS : TOWN_SOUNDS),
		...(game.building === "guild" ? (["company-hired"] as const) : []),
		...(hasCompany ? COMPANY_SOUNDS : []),
		...(isBelow ? detailsOfAir(game.room.world?.style ?? "caves") : []),
	];
}

/** The sound of something that happened to a spell, or null for what is told another way. */
function spellSound({ kind, spell }: SpellEvent): Sound | null {
	if (kind === "cast") return [`${spell}-cast`, 0.6];
	if (kind === "echo") return [`${spell}-cast`, 0.35];
	if (kind === "cooling") return ["cursor", 0.3];
	if (kind === "no-mana" || kind === "no-fallen") return ["no-mana", 0.5];
	if (kind === "impact" || kind === "bolt") return [`${spell}-impact`, 0.5];
	if (kind === "explosion" || kind === "frozen") return [`${spell}-impact`, 0.7];
	if (kind === "mended") return ["ready", 0.6];
	return kind === "improved" ? ["ready", 0.7] : null;
}

/** The spells whose sound happens at the far end of them. */
const LANDING: ReadonlySet<SpellEvent["kind"]> = new Set<SpellEvent["kind"]>([
	"impact",
	"bolt",
	"explosion",
	"frozen",
]);

/** Whether a place sounds: a rune about to go off, and what lasts for as long as its button is held. */
function isSounding(zone: SpellZone): boolean {
	return isLit(zone) || SPELLBOOK[zone.cast.spell].held !== undefined;
}

/** What the ears of one page remember between frames. */
export class Soundscape {
	#player: SoundPlayer;
	#game: Game | null = null;
	#frame = 0;
	/** The last action seen of each foe, which tells when a new one begins. */
	#actions = new WeakMap<Foe, Foe["action"]>();
	#spikes: SpikeState = "down";
	#encounter: Game["encounter"] = null;
	/** What ailed the character in the last frame. */
	#ailing: ReadonlySet<SoundName> = new Set<SoundName>();
	#wasOpen = false;
	/** The room of the last frame, and how long the character had been in it. */
	#stay: { room: Room | null; clock: number } = { room: null, clock: 0 };
	/** Silences the chant that sounds now. */
	#hush: (() => void) | null = null;
	/** The spells in the air, with when each sounds again and how to end it. */
	#flights = new Map<SpellId, { again: number; hush: () => void }>();

	/** Speaks through a player, which it also tells what to get ready. */
	constructor(player: SoundPlayer) {
		this.#player = player;
	}

	/** Sounds everything that happened in the last frame of play. */
	react(game: Game, events: ReadonlyArray<GameEvent>, magic?: Spellcraft): void {
		if (game !== this.#game) this.#follow(game);
		if (events.length > 0 || this.#frame % LOOK_EVERY === 0) {
			this.#player.prepare(soundsFor(game, magic?.known));
		}
		this.#frame += 1;
		for (let event of events) this.#play(soundOf(event, game));
		this.#watchFoes(game);
		this.#watchPlace(game);
		if (magic !== undefined) this.#watchMagic(game, magic);
	}

	/** Starts listening to another playthrough as it is, so nothing that already was makes a sound. */
	#follow(game: Game): void {
		this.#game = game;
		this.#frame = 0;
		this.#spikes = spikesAt(game.room, game.clock);
		this.#encounter = game.encounter;
		this.#ailing = ailmentsOf(game);
		this.#wasOpen = isDoorOpen(game);
		this.#hush?.();
		this.#hush = null;
		for (let { hush } of this.#flights.values()) hush();
		this.#flights.clear();
	}

	/** Plays a sound with its volume, when there is one. */
	#play(sound: Sound | null | undefined): void {
		if (sound !== null && sound !== undefined) this.#player.play(...sound);
	}

	/** Hears each foe that begins to prepare an attack, and each boss that runs out of breath. */
	#watchFoes({ hero, room }: Game): void {
		for (let foe of room.foes) {
			if (this.#actions.get(foe) === foe.action) continue;
			this.#actions.set(foe, foe.action);
			let isCall = isCalling(foe);
			let warning = isCall ? callOf(foe.species) : warningOf(foe.species);
			if (foe.action.kind === "windup" && warning !== null)
				this.#play([warning, (isCall ? 0.9 : 0.5) * nearness(hero, foe)]);
			let gasp = isTired(foe) ? bossSoundOf(foe.species, "tired") : null;
			if (gasp !== null) this.#play([gasp, 0.7]);
		}
	}

	/** Hears poison, fire and cold take hold, spikes rise, a page unfold, and the great door of the last floor. */
	#watchPlace(game: Game): void {
		let { clock, encounter, hero, room } = game;
		let ailing = ailmentsOf(game);
		for (let name of ailing) if (!this.#ailing.has(name)) this.#play([name, 0.5]);
		this.#ailing = ailing;

		let spikes = spikesAt(room, clock);
		if (spikes === "up" && this.#spikes !== "up") {
			let volume = Math.max(0, ...spikesOf(room).map((at) => nearness(hero, at)));
			if (volume > 0) this.#play(["spikes", 0.35 * volume]);
		}
		this.#spikes = spikes;

		if (this.#stay.room === room) {
			for (let sound of hearDetail(game, this.#stay.clock, clock)) this.#play(sound);
		}
		this.#stay = { room, clock };

		if (encounter !== this.#encounter && encounter?.kind === "fragment")
			this.#play(["letter", 0.6]);
		this.#encounter = encounter;

		let isOpen = isDoorOpen(game);
		if (isOpen && !this.#wasOpen) this.#play(["great-door", 0.8]);
		this.#wasOpen = isOpen;
	}

	/** Hears a chant until its spell leaves or it is cut short, and each spell for as long as it lasts. */
	#watchMagic({ hero }: Game, { events, field }: Spellcraft): void {
		for (let event of events) {
			let { kind } = event;
			if (kind === "chanting" || kind === "cancelled" || kind === "cast") {
				this.#hush?.();
				this.#hush = kind === "chanting" ? this.#player.play("chant", 0.5) : null;
			}
			if (event.isWoven === true) this.#play(["ready", 0.4]);
			let sound = spellSound(event);
			if (sound === null) continue;
			let [name, volume] = sound;
			this.#play([name, volume * (LANDING.has(kind) ? nearness(hero, event) : 1)]);
		}
		this.#watchFlights(field);
	}

	/**
	 * Repeats the sound of the spells in the air, and ends that of the ones that are over. A rune that waits
	 * is heard once it is about to go off.
	 */
	#watchFlights({ bolts, falls, storms, zones }: Spellcraft["field"]): void {
		let now = performance.now();
		let heard = [...bolts, ...falls, ...storms, ...zones.filter(isSounding)];
		let flying = new Set(heard.map(({ cast }) => cast.spell));
		for (let [spell, { hush }] of this.#flights) {
			if (flying.has(spell)) continue;
			hush();
			this.#flights.delete(spell);
		}
		for (let spell of flying) {
			if (now < (this.#flights.get(spell)?.again ?? 0)) continue;
			let hush = this.#player.play(`${spell}-flight`, 0.35);
			this.#flights.set(spell, { again: now + FLIGHT_EVERY, hush });
		}
	}
}

/**
 * Whether the door of the Abyss is open and its words are over. The rules open it as the duel ends, and
 * the farewell comes before anyone sees it move.
 */
function isDoorOpen({ encounter, progress: { world } }: Game): boolean {
	let isFarewell = encounter?.kind === "scene" && encounter.scene === "yielding";
	return (world?.story.opened ?? null) !== null && !isFarewell;
}

/** The sounds of what ails the character now, each heard once as it takes hold. */
function ailmentsOf({ hero }: Game): ReadonlySet<SoundName> {
	let names = new Set<SoundName>();
	if (hero.poisoned > 0) names.add("poison");
	if (hero.burning > 0) names.add("burn");
	if (hero.slowed > 0) names.add("slow");
	return names;
}

/** The middle of each tile of spikes of a room. */
function spikesOf({ world }: Room): Vector[] {
	return (world?.ground ?? []).flatMap((line, row) =>
		Array.from(line).flatMap((ground, column) =>
			ground === "^" ? [{ x: (column + 0.5) * TILE, y: (row + 0.5) * TILE }] : [],
		),
	);
}
