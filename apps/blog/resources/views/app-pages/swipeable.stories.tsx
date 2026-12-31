/**
 * A row of cards that scrolls sideways one card at a time, and one that stops scrolling once
 * every card fits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { border } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { p } from "@sdxc/u/size";

import { Swipeable } from "~/resources/views/app-pages/swipeable";

const CARDS = ["Reveal a card", "Sing the song", "Swipe for the next one", "Shake things up"];

/** The cards of a row. */
function cards() {
	return CARDS.map((card) => (
		<li key={card} mix={[p(6), rounded("lg"), border({ width: 1, color: "neutral" })]}>
			{card}
		</li>
	));
}

export default {
	scrolls: () => (
		<Swipeable label="How to play" column="78cqi">
			{cards()}
		</Swipeable>
	),
	fitsWhenWide: () => (
		<Swipeable label="How to play" column="78cqi" fitsFrom="40rem" fitColumn="minmax(0, 1fr)">
			{cards()}
		</Swipeable>
	),
} satisfies Stories;
