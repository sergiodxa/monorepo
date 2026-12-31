/**
 * The time left until a moment: from a fixed now, in a page's own type, without seconds and after
 * the moment. The sale's countdown ticks, and its button brings the last five seconds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, css, on } from "@remix-run/component";
import { vstack } from "@sdxc/u/layout";

import { Button } from "../components/button.js";

import { Countdown } from "./countdown.js";

/** When the doors open. */
const DOORS = "2027-04-15T06:30:00Z";

/** The moment the still countdowns count from, so every render draws the same figures. */
const NOW = "2027-01-01T09:00:00Z";

/** How long the sale's countdown runs from when the story opens. */
const SALE_MS = 65_000;

/** How much time the button leaves on it. */
const LAST_SECONDS_MS = 5_000;

/** Starts counting once it is in the browser, so the clock always has time left to show. */
export const Sale = clientEntry(import.meta.url, function Sale(handle: Handle) {
	let start: number | null = null;
	let length = SALE_MS;

	/** Counts `ms` down from the viewer's clock. */
	function countFrom(ms: number) {
		start = Date.now();
		length = ms;
		void handle.update();
	}

	handle.queueTask(() => countFrom(SALE_MS));

	return () => (
		<div mix={vstack({ gap: 4, align: "start" })}>
			{start === null ? (
				<Countdown to={Date.parse(NOW) + SALE_MS} now={NOW} done="The sale is over" />
			) : (
				<Countdown key={start} to={start + length} now={start} done="The sale is over" live />
			)}
			<Button variant="outline" mix={on("click", () => countFrom(LAST_SECONDS_MS))}>
				Skip to the last seconds
			</Button>
		</div>
	);
});

export default {
	looks: () => (
		<div mix={vstack({ gap: 8, align: "start" })}>
			<Countdown to={DOORS} now={NOW} done="Doors are open" />
			<div
				mix={css({
					"--ui-countdown-value-size": "2.5rem",
					"--ui-countdown-value-color": "var(--ui-brand-fg)",
				})}
			>
				<Countdown
					to={DOORS}
					now={NOW}
					done="Doors are open"
					aria-label="Time left until the doors open"
				/>
			</div>
			<Countdown
				to={DOORS}
				now={NOW}
				seconds={false}
				labels={{ days: "días", hours: "horas", minutes: "minutos" }}
				done="Puertas abiertas"
			/>
		</div>
	),
	done: () => <Countdown to="2026-04-16T06:30:00Z" now={NOW} done="Doors are open" />,
	ticking: () => <Sale />,
} satisfies Stories;
