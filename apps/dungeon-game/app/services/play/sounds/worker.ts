/**
 * Renders sounds on a thread of its own, one variant for each message, so getting a place's sounds
 * ready never takes a frame from the game. The samples are handed over whole, at no cost to the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SoundName } from "../sounds";

import { renderSound, soundNamed } from "../sounds";

/** A variant of a sound to render. */
export interface Wanted {
	name: SoundName;
	variant: number;
}

/** A variant of a sound once it is ready to play. */
export interface Ready extends Wanted {
	samples: Float32Array<ArrayBuffer>;
}

addEventListener("message", ({ data }: MessageEvent<Wanted>) => {
	let { variant } = data;
	let name = soundNamed(data.name);
	if (name === null) return;
	let samples = new Float32Array(renderSound(name, variant));
	postMessage({ name, variant, samples } satisfies Ready, { transfer: [samples.buffer] });
});
