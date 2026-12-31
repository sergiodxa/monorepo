/**
 * The band of Encore's landing that shows the deck: five real cards, one pile on a phone and a
 * row on a wide screen, each turning over at a tap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { m, p } from "@sdxc/u/size";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { CardId } from "~/resources/content/encore/copy";

import { nearView } from "~/resources/views/app-pages/near-view";
import { copyOf, FlipCard } from "~/resources/views/encore/parts";

/** The cards the deck band deals face down, hand-written ones around a combined challenge, each with its lean. */
const DECK: ReadonlyArray<{ card: CardId; tilt: number }> = [
	{ card: "a001", tilt: -3 },
	{ card: "a002", tilt: 2 },
	{ card: "a060", tilt: -1.5 },
	{ card: "generated", tilt: 3 },
	{ card: "a100", tilt: -2 },
];

/**
 * The deck: five cards face down, turning over at a tap to show a real challenge. On a phone
 * they lie in one pile whose top card flips in place, the rest staying face down beneath it;
 * on a wide band they sit in a row, each one flippable.
 *
 * @returns The render function producing the band.
 */
export function Deck(handle: Handle) {
	return () => {
		let t = copyOf(handle).deck;
		return (
			<LandingSection id="deck" tone="tinted" inset mix={[nearView(760)]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.title}</LandingHeader.Title>
					<LandingHeader.Description>{t.description}</LandingHeader.Description>
				</LandingHeader>
				<div mix={[raw({ containerType: "inline-size" })]}>
					<ul
						aria-label={t.listLabel}
						mix={[
							m(0),
							p(0),
							raw({
								"--card": "min(72cqi, 16rem)",
								listStyle: "none",
								display: "grid",
								justifyContent: "center",
								gridTemplateColumns: "var(--card)",
								"& > li": { gridArea: "1 / 1", position: "relative" },
								"& > li:not(:last-child)": { pointerEvents: "none" },
								"@container (min-width: 60rem)": {
									gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
									justifyContent: "stretch",
									gap: "1rem",
									"& > li": { gridArea: "auto" },
									"& > li:not(:last-child)": { pointerEvents: "auto" },
								},
							}),
						]}
					>
						{DECK.map(({ card, tilt }, index) => (
							<li
								key={card}
								mix={[
									raw({
										paddingBlock: "0.5rem",
										"@container (max-width: 59.99rem)": {
											translate: `0 ${(DECK.length - 1 - index) * -0.35}rem`,
										},
									}),
								]}
							>
								<FlipCard card={card} badge={t.generated} tilt={tilt} />
							</li>
						))}
					</ul>
				</div>
			</LandingSection>
		);
	};
}
