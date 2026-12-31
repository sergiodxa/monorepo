/**
 * The hand of cards a visitor of Encore's landing draws from: face down, turned over, and with no
 * card left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { RemixNode } from "remix/component";

import { encoreBand } from "~/app/test/story-bands";
import { EncoreDraw } from "~/resources/components/encore-draw";
import { ENCORE_COPY } from "~/resources/content/encore";

const COPY = ENCORE_COPY["en"];

/** The hand, holding as many cards as `count`. */
function hand(count: number): RemixNode {
	return (
		<EncoreDraw
			cards={[COPY.cards.a024, COPY.cards.a008, COPY.cards.a090].slice(0, count)}
			store={{
				href: "https://apps.apple.com/app/example/id1",
				label: COPY.appStore,
				language: COPY.badge,
			}}
			labels={{
				reveal: COPY.deck.reveal,
				draw: COPY.play.draw,
				shuffle: COPY.play.shuffle,
				left: COPY.play.left,
				end: COPY.play.end,
			}}
		/>
	);
}

export default {
	faceDown: () => encoreBand(hand(3)),
	turnedOver: () => encoreBand(<div data-story-press="button">{hand(3)}</div>),
	noneLeft: () => encoreBand(hand(0)),
} satisfies Stories;
