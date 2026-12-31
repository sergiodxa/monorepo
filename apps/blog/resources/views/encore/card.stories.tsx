/**
 * A card of the deck as the app draws it: its face, a face with a long challenge, one with no
 * title, and its back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { maxIs } from "@sdxc/u/size";

import { encoreBand } from "~/app/test/story-bands";
import { PlayingCard } from "~/resources/views/encore/card";

/** The width a card has in a column of the landing. */
function Column(handle: Handle<{ children: RemixNode }>) {
	return () => <div mix={[maxIs("16rem")]}>{handle.props.children}</div>;
}

export default {
	face: () =>
		encoreBand(
			<Column>
				<PlayingCard title="Earworm" prompt="Sing the song currently stuck in your head." />
			</Column>,
		),
	longChallenge: () =>
		encoreBand(
			<Column>
				<PlayingCard
					title="Everybody knows this one"
					prompt="Choose a song you believe every single person here knows. Everyone joins in on the chorus."
				/>
			</Column>,
		),
	untitled: () =>
		encoreBand(
			<Column>
				<PlayingCard prompt="Sing a duet about the weather with a total stranger." />
			</Column>,
		),
	faceDown: () =>
		encoreBand(
			<Column>
				<PlayingCard faceDown />
			</Column>,
		),
} satisfies Stories;
