/**
 * The band of Encore's landing that lets the reader play: three real cards to flip, sing and draw
 * again before the page explains anything.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { CardId } from "~/resources/content/encore/copy";

import { ENCORE_APP_STORE_URL } from "~/config/encore";
import { EncoreDraw } from "~/resources/components/encore-draw";
import { Backdrop } from "~/resources/views/encore/landing/backdrop";
import { copyOf } from "~/resources/views/encore/parts";

/** The sample the playable card deals: three real cards no other band shows, never the deck. */
const SAMPLE: ReadonlyArray<CardId> = ["a024", "a008", "a090"];

/**
 * The reader's turn: three real cards, face down on the game's backdrop, to flip, sing and
 * draw again before the page explains anything else, ending on the App Store for the rest.
 *
 * @returns The render function producing the band.
 */
export function YourTurn(handle: Handle) {
	return () => {
		let t = copyOf(handle);
		return (
			<LandingSection id="play" align="center">
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>{t.play.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.play.title}</LandingHeader.Title>
					<LandingHeader.Description>{t.play.description}</LandingHeader.Description>
				</LandingHeader>
				<div
					mix={[
						rounded("xl"),
						raw({
							inlineSize: "100%",
							position: "relative",
							isolation: "isolate",
							overflow: "hidden",
							paddingBlock: "clamp(3.75rem, 8cqi, 5rem) clamp(1.25rem, 4cqi, 2.5rem)",
							paddingInline: "clamp(1.5rem, 6cqi, 4rem)",
						}),
					]}
				>
					<Backdrop />
					<EncoreDraw
						cards={SAMPLE.map((card) => t.cards[card])}
						store={{ href: ENCORE_APP_STORE_URL, label: t.appStore, language: t.badge }}
						labels={{
							reveal: t.deck.reveal,
							draw: t.play.draw,
							shuffle: t.play.shuffle,
							left: t.play.left,
							end: t.play.end,
						}}
					/>
				</div>
			</LandingSection>
		);
	};
}
