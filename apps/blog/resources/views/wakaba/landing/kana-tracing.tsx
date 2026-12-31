/**
 * The band of Wakaba's landing about drawing each kana by hand, stroke by stroke.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate } from "@sdxc/u/layout";
import { is, maxIs, mi, pbs } from "@sdxc/u/size";
import { FeatureBand, LandingHeader } from "@sdxc/ui/landing";

import { nearView } from "~/resources/views/app-pages/near-view";
import { copyOf, Phone } from "~/resources/views/wakaba/parts";

/**
 * Kana tracing: a stroke drawn over the guide on an iPad beside the stroke-order guide for 水
 * on an iPhone, sized so both devices stand about as tall, on an inset band.
 *
 * @returns The render function producing the band.
 */
export function KanaTracing(handle: Handle) {
	return () => {
		let t = copyOf(handle);
		return (
			<FeatureBand id="writing" mix={[nearView(760)]} layout="split" tone="tinted" inset>
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t.writing.eyebrow}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t.writing.title}</LandingHeader.Title>
						{t.writing.description ? (
							<LandingHeader.Description>{t.writing.description}</LandingHeader.Description>
						) : null}
					</LandingHeader>
					<ul>
						{t.writing.items.map((item) => (
							<li key={item}>{item}</li>
						))}
					</ul>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<div
						mix={[
							grid(),
							gap(4),
							gridTemplate({ columns: "minmax(0, 7fr) minmax(0, 5fr)" }),
							maxIs("34rem"),
							mi("auto"),
							is("full"),
							raw({ alignItems: "start" }),
						]}
					>
						<Phone screen="kana-tracing" />
						<div mix={[pbs(10)]}>
							<Phone screen="stroke-guide" />
						</div>
					</div>
				</FeatureBand.Media>
			</FeatureBand>
		);
	};
}
