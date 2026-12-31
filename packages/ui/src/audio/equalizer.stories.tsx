/**
 * The playing mark at three sizes in the brand color, bouncing as music plays, and the same mark
 * inside a paused player, where every bar holds still.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { hstack } from "@sdxc/u/layout";

import { Equalizer } from "./equalizer.js";

export default {
	playing: () => (
		<div mix={[hstack({ gap: 8, align: "end" }), css({ color: "var(--ui-brand-fg)" })]}>
			<Equalizer label="Now playing" mix={css({ fontSize: "1rem" })} />
			<Equalizer label="Now playing" mix={css({ fontSize: "1.5rem" })} />
			<Equalizer label="Now playing" mix={css({ fontSize: "2.5rem" })} />
		</div>
	),
	paused: () => (
		<div
			data-audio-paused=""
			mix={[hstack({ gap: 2, align: "center" }), css({ color: "var(--ui-neutral-fg-muted)" })]}
		>
			<Equalizer label="Paused" mix={css({ fontSize: "2.5rem" })} />
			Paused
		</div>
	),
} satisfies Stories;
