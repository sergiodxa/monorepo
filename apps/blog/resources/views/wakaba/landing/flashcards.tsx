/**
 * The band of Wakaba's landing about the flashcards.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, repeat } from "@sdxc/u/layout";
import { is, maxIs, mi, pbs } from "@sdxc/u/size";
import { FeatureBand, LandingHeader } from "@sdxc/ui/landing";

import { nearView } from "~/resources/views/app-pages/near-view";
import { copyOf, Phone } from "~/resources/views/wakaba/parts";

/**
 * The flashcards: a card for 水 and the back of one with its conjugations, the two faces of
 * the same deck, beside what every card carries.
 *
 * @returns The render function producing the band.
 */
export function Flashcards(handle: Handle) {
	return () => {
		let t = copyOf(handle);
		return (
			<FeatureBand id="flashcards" mix={[nearView(780)]} layout="split" lean="media">
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t.flashcards.eyebrow}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t.flashcards.title}</LandingHeader.Title>
						{t.flashcards.description ? (
							<LandingHeader.Description>{t.flashcards.description}</LandingHeader.Description>
						) : null}
					</LandingHeader>
					<ul>
						{t.flashcards.items.map((item) => (
							<li key={item}>{item}</li>
						))}
					</ul>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<div
						mix={[
							grid(),
							gap(4),
							gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") }),
							maxIs("30rem"),
							mi("auto"),
							is("full"),
							raw({ alignItems: "start" }),
						]}
					>
						<Phone screen="flashcards-water" />
						<div mix={[pbs(10)]}>
							<Phone screen="conjugations" />
						</div>
					</div>
				</FeatureBand.Media>
			</FeatureBand>
		);
	};
}
