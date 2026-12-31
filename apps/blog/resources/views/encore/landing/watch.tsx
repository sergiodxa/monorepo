/**
 * The band of Encore's landing about the Apple Watch, which deals and flips the cards from the
 * wrist.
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
import { copyOf, Watch } from "~/resources/views/encore/parts";

/**
 * The Watch remote: the card ready on the wrist and the challenge revealed, beside what the
 * Watch can do and what it needs.
 *
 * @returns The render function producing the band.
 */
export function WatchBand(handle: Handle) {
	return () => {
		let t = copyOf(handle).watch;
		return (
			<FeatureBand id="watch" mix={[nearView(700)]} layout="split">
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t.eyebrow}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t.title}</LandingHeader.Title>
						<LandingHeader.Description>{t.description}</LandingHeader.Description>
					</LandingHeader>
					<ul>
						{t.items.map((item) => (
							<li key={item}>{item}</li>
						))}
					</ul>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<div
						mix={[
							grid(),
							gap(5),
							gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") }),
							maxIs("26rem"),
							mi("auto"),
							is("full"),
							raw({ alignItems: "start" }),
						]}
					>
						<Watch screen="watch-ready" />
						<div mix={[pbs(10)]}>
							<Watch screen="watch-challenge" />
						</div>
					</div>
				</FeatureBand.Media>
			</FeatureBand>
		);
	};
}
