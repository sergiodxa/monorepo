/**
 * Groups of notes that the spells of more than one branch are made of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Blip } from "../recipe";

import { burst, buzz, clang } from "../recipe";

/** The same notes, later. */
export function after(at: number, blips: Blip[]): Blip[] {
	return blips.map((blip) => ({ ...blip, at: (blip.at ?? 0) + at }));
}

/** A strike of lightning: a snap, then a wire that shakes. */
export function zap(at: number, pitch: number, decay: number, gain: number): Blip[] {
	return [
		burst(at, 0.03, gain, 5000, 3000),
		{ instrument: buzz({ attack: 0.001, decay, gain, from: 19, time: 0.03 }), pitch, at },
	];
}

/** Bones that knock against each other, a few times. */
export function rattle(at: number, count: number, shift: number): Blip[] {
	return Array.from({ length: count }, (_, index) => ({
		instrument: clang(0.05, 0.3 - index * 0.02),
		pitch: 70 + shift + ((index * 7) % 9),
		at: at + index * 0.09 + (index % 3) * 0.03,
	}));
}
