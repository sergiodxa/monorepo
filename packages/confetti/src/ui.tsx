/**
 * Confetti as a `remix/component` component, for a page the server renders because something
 * good happened: a form posts, redirects, and the next page celebrates. A click handler calls
 * `confetti()` from `@sdxc/confetti` directly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { EntryComponent, Handle } from "@remix-run/component";
import type { Color } from "@sdxc/color";

import { clientEntry, ref } from "@remix-run/component";

import type { ConfettiOptions, Flight } from "./confetti.js";
import type { ShapeName } from "./shapes.js";

import { confetti } from "./confetti.js";

/** The props {@link Confetti} accepts. */
export namespace Confetti {
	/** How the burst looks; every default is that of a full-page `confetti()`. */
	export interface Props extends Flight {
		/** One color, or several each piece picks from: CSS colors, or `Color` values. */
		colors?: Color | string | ReadonlyArray<Color | string>;
		/** One built-in shape, or several each piece picks from. */
		shapes?: ShapeName | readonly ShapeName[];
		/**
		 * Draws in a worker, which stays smooth while the page is still loading.
		 *
		 * @default false
		 */
		worker?: boolean;
	}
}

/** The props {@link ConfettiMount} accepts. */
export namespace ConfettiMount {
	/** The burst with its colors written as CSS, the form that travels to the browser. */
	export type Props = Pick<Flight, keyof Flight> & {
		colors?: string[];
		shapes?: ShapeName[];
		worker?: boolean;
	};
}

/** Loads the version that draws in a worker, so only a page that asks for it downloads it. */
async function throwInWorker(options: ConfettiOptions): Promise<void> {
	let { confetti } = await import("./worker.js");
	await confetti(options);
}

/**
 * The client entry that throws the burst when it mounts and clears it when it leaves the page.
 * {@link Confetti} renders it; apps register its module only.
 */
export const ConfettiMount: EntryComponent<ConfettiMount.Props> = clientEntry(
	"@sdxc/confetti/ui#ConfettiMount",
	function ConfettiMount(handle: Handle<ConfettiMount.Props>) {
		let celebrate = ref((_, signal) => {
			let { worker, ...options } = handle.props;
			if (worker) void throwInWorker({ ...options, signal });
			else void confetti({ ...options, signal });
		});

		return () => <span hidden mix={[celebrate]} />;
	},
);

/**
 * Throws confetti over the page once, when it mounts. Rendering it again in the same place
 * keeps quiet, so a frame that reloads around it celebrates one time; a new `key` replays it.
 *
 * @param handle - Component handle exposing the burst's props
 * @returns A render function producing the client entry
 * @example {upgraded && <Confetti colors={brand} shapes="star" />}
 */
export function Confetti(handle: Handle<Confetti.Props>) {
	return () => {
		let { colors, shapes, ...flight } = handle.props;

		return (
			<ConfettiMount
				{...flight}
				colors={colors === undefined ? undefined : [colors].flat().map(String)}
				shapes={shapes && [shapes].flat()}
			/>
		);
	};
}
