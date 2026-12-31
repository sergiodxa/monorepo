/**
 * The pieces Encore's pages share: the wordmark, the call to the App Store, a framed phone and
 * watch, and a card that turns over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { gap, grid } from "@sdxc/u/layout";
import { maxIs, p } from "@sdxc/u/size";

import { encoreBand } from "~/app/test/story-bands";
import {
	AppStoreCall,
	DeckCard,
	FlipCard,
	Phone,
	Sparkles,
	Watch,
	Wordmark,
} from "~/resources/views/encore/parts";

/** The width a piece has in a column of the landing. */
function Column(handle: Handle<{ children: RemixNode }>) {
	return () => <div mix={[grid(), gap(4), p(4), maxIs("18rem")]}>{handle.props.children}</div>;
}

export default {
	wordmark: () =>
		encoreBand(
			<Column>
				<Wordmark />
			</Column>,
		),
	appStore: () =>
		encoreBand(
			<Column>
				<AppStoreCall />
			</Column>,
		),
	phone: () =>
		encoreBand(
			<Column>
				<Phone screen="challenge" eager />
			</Column>,
		),
	watch: () =>
		encoreBand(
			<Column>
				<Watch screen="watch-ready" />
			</Column>,
		),
	deckCard: () =>
		encoreBand(
			<Column>
				<DeckCard card="a024" />
			</Column>,
			"ja",
		),
	flipCard: () =>
		encoreBand(
			<Column>
				<FlipCard card="a024" tilt={-3} />
			</Column>,
		),
	flippedCard: () =>
		encoreBand(
			<Column>
				<div data-story-press="label">
					<FlipCard card="a024" />
				</div>
			</Column>,
		),
	sparkles: () => encoreBand(<Sparkles seed={3} />),
} satisfies Stories;
