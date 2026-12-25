/**
 * Who or what wounded the character last. It is kept small and apart from the foe itself, which may
 * have fallen while its arrow was still in the air, so the end of a life can always say what ended it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, FoeSpecies, Room } from "./types";

/** The traps that wound. */
export const TRAPS = ["spikes", "arrows"] as const;

/** One of the traps. */
export type TrapId = (typeof TRAPS)[number];

/** A foe that landed a blow. Its species already tells a boss or a wanderer from the rest. */
export interface FoeBlow {
	by: "foe";
	/** Its number in the room, which finds it there while it stands. */
	id: number;
	species: FoeSpecies;
	strong: boolean;
	rare: boolean;
	/** Whether it is the champion of its room. */
	isChampion: boolean;
}

/** A trap that landed a blow. */
export interface TrapBlow {
	by: "trap";
	trap: TrapId;
}

/** The last thing that wounded the character. */
export type LastBlow = FoeBlow | TrapBlow;

/** The blow of a foe of a room. Whoever a champion calls to its side is not one. */
export function blowOf(room: Room, { id, rare, species, strong }: Foe): FoeBlow {
	let isChampion = room.world?.kind === "champion" && strong;
	return { by: "foe", id, species, strong, rare, isChampion };
}

/** The blow of a trap. */
export function trapBlow(trap: TrapId): TrapBlow {
	return { by: "trap", trap };
}
