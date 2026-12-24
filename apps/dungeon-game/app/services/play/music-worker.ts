/**
 * Renders the music on a thread of its own, one theme for each message, so no frame of the game ever
 * waits for it. The samples are handed over whole, which costs the page no copy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Theme } from "./music";

import { renderTheme, themeNamed } from "./music";

/** A theme once it is ready to play. */
export interface Rendered {
	theme: Theme;
	samples: Float32Array<ArrayBuffer>;
}

addEventListener("message", ({ data }: MessageEvent<Theme>) => {
	let theme = themeNamed(data);
	if (theme === null) return;
	let samples = new Float32Array(renderTheme(theme));
	postMessage({ theme, samples } satisfies Rendered, { transfer: [samples.buffer] });
});
