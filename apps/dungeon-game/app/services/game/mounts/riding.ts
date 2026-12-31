/**
 * The animal that carries the character: getting on and off it, its bar, which only moving spends, and
 * its hearts, which it loses with each hit that reaches its rider until it runs away. It never dies, and
 * it comes back whole wherever nobody fights.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Controls, Hero, Progress } from "../types";

import { isPeaceful } from "../world/conditions";

import type { MountId } from "./kinds";

import { RIDING_SPEED, TRAITS, VIGOR } from "./balance";

/** The animal of a trip. It is only in the room while it is ridden. */
export interface Mount {
	kind: MountId;
	isRidden: boolean;
	/** What is left of its bar, up to what {@link TRAITS} gives its kind. */
	vigor: number;
	/** Seconds left before its bar starts to return. */
	breath: number;
	/** Whether its bar ran out, which keeps it at a walk until it has rested a little. */
	isSpent: boolean;
	hearts: number;
	/** Seconds before a skunk has more of its smell. */
	reek: number;
	/** Whether it ran away, and is out of reach until the next place without fights. */
	hasFled: boolean;
}

/** The part of a mount a save keeps. */
export type SavedMount = Pick<Mount, "isRidden" | "vigor" | "hearts" | "hasFled">;

/** The animal that comes along with a playthrough, or null without one. */
export function mountOf({ cheats, mounts }: Pick<Progress, "cheats" | "mounts">): MountId | null {
	return mounts.chosen ?? mounts.found.at(-1) ?? (cheats.mount ? "capybara" : null);
}

/** A rested animal, waiting to be called. */
export function restedMount(kind: MountId): Mount {
	return {
		kind,
		isRidden: false,
		vigor: TRAITS[kind].vigor,
		breath: 0,
		isSpent: false,
		hearts: TRAITS[kind].hearts,
		reek: 0,
		hasFled: false,
	};
}

/** The mount the character is on, or null on foot. Someone who has fallen is on the floor. */
export function riddenBy({ action, mount }: Pick<Hero, "action" | "mount">): Mount | null {
	return mount?.isRidden === true && action.kind !== "fallen" ? mount : null;
}

/** Whether the button would call the animal, or let it go, for a character standing in the calm. */
export function canSwitchMount(game: Game): boolean {
	let { hero, magic, place, room } = game;
	let { mount } = hero;
	if (place !== "floor" || !mount || mount.hasFled || room.animal?.isPlaying === true) return false;
	return game.isCalm && !hero.moving && hero.action.kind === "free" && magic.chant === null;
}

/** Gets the character on or off, answering whether the press was for that. A step or a foe awake makes it a dodge. */
export function switchMount(game: Game, { move }: Controls): boolean {
	let { mount } = game.hero;
	if (!mount || move.x !== 0 || move.y !== 0 || !canSwitchMount(game)) return false;
	if (mount.isRidden) getOff(game);
	else {
		mount.isRidden = true;
		game.hero.guard = null;
		game.emit("mounted", game.hero);
	}
	return true;
}

/** Puts the character on their feet. */
export function getOff(game: Game): void {
	let { mount } = game.hero;
	if (!mount?.isRidden) return;
	mount.isRidden = false;
	game.emit("dismounted", game.hero);
}

/** Pays for a dodge of the mount, answering whether its bar had enough. */
export function payLeap(mount: Mount): boolean {
	let { leapCost } = TRAITS[mount.kind];
	if (mount.vigor < leapCost) return false;
	mount.vigor -= leapCost;
	mount.breath = VIGOR.delay;
	return true;
}

/** Whether a mount can run: one whose bar ran out walks until it has got some of it back. */
export function canGallop({ isSpent, vigor }: Mount): boolean {
	return !isSpent && vigor > 0;
}

/** Takes from the bar what running for some seconds costs. */
export function gallop(game: Game, mount: Mount, seconds: number): void {
	mount.vigor = Math.max(0, mount.vigor - VIGOR.run * seconds);
	mount.breath = VIGOR.delay;
	if (mount.vigor > 0) return;
	mount.isSpent = true;
	game.emit("mount-tired", game.hero);
}

/** The speed of a mount while its rider does something. */
export function ridingSpeed(
	{ kind }: Pick<Mount, "kind">,
	{ action }: Pick<Hero, "action">,
	isRunning: boolean,
): number {
	switch (action.kind) {
		case "free":
			return isRunning ? TRAITS[kind].run : RIDING_SPEED.walk;
		case "swing":
		case "charge":
		case "drink":
			return RIDING_SPEED[action.kind];
		default:
			return 0;
	}
}

/** Takes a heart for a hit that reached the rider. With the last one it runs away, and leaves them on their feet. */
export function scareMount(game: Game): void {
	let mount = riddenBy(game.hero);
	if (mount === null) return;
	mount.hearts--;
	if (mount.hearts > 0) {
		game.emit("mount-hurt", game.hero);
		return;
	}
	mount.isRidden = false;
	mount.hasFled = true;
	game.emit("mount-fled", game.hero, { mount: mount.kind });
}

/**
 * Keeps the animal for a step: it goes along only on the floors of the dungeon, its bar returns, and any
 * place at peace gives it back whole, also after it ran away.
 */
export function stepMount(game: Game, seconds: number): void {
	let { hero, place, progress, room } = game;
	let kind = mountOf(progress);
	if (kind === null || place !== "floor") {
		hero.mount = null;
		return;
	}
	if (hero.mount?.kind !== kind) hero.mount = restedMount(kind);
	let { mount } = hero;
	let { hearts, recovery, vigor } = TRAITS[kind];
	if (hero.action.kind === "fallen") mount.isRidden = false;
	mount.breath = Math.max(0, mount.breath - seconds);
	mount.reek = Math.max(0, mount.reek - seconds);
	if (mount.breath === 0) {
		let pace = mount.isRidden ? recovery : (recovery * VIGOR.resting) / VIGOR.ridden;
		mount.vigor = Math.min(vigor, mount.vigor + pace * seconds);
	}
	if (mount.vigor >= VIGOR.rested) mount.isSpent = false;
	if (room.world === undefined || !isPeaceful(room.world)) return;
	if (mount.hasFled) game.emit("mount-back", hero, { mount: kind });
	mount.hearts = hearts;
	mount.hasFled = false;
}

/** What a save keeps of the animal, or null for one that is rested and out of sight. */
export function describeMount({ mount }: Hero): SavedMount | null {
	if (!mount) return null;
	let { hasFled, hearts, isRidden, vigor } = mount;
	return { isRidden, vigor, hearts, hasFled };
}

/** Brings the animal back as a save left it. */
export function restoreMount({ hero, progress }: Game, saved: SavedMount): void {
	let kind = mountOf(progress);
	if (kind === null) return;
	hero.mount = {
		...restedMount(kind),
		...saved,
		vigor: Math.min(TRAITS[kind].vigor, saved.vigor),
		hearts: Math.min(TRAITS[kind].hearts, saved.hearts),
	};
}
