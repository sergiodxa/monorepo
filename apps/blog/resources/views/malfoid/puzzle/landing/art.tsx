/**
 * The band of Malfoid Puzzle's landing about the illustrations a finished puzzle leaves in the
 * gallery.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { borderEdge, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, items, repeat, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { is, m, maxIs, mbs, mi, p, pi } from "@sdxc/u/size";
import { leading, text, weight } from "@sdxc/u/typography";
import { Heading } from "@sdxc/ui";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { BandProps } from "~/resources/views/malfoid/puzzle/landing/band";

import { nearView } from "~/resources/views/app-pages/near-view";
import { PuzzlePhone } from "~/resources/views/malfoid/puzzle/parts";

/**
 * Making the art yours: the finished puzzle and the gallery in real screenshots, beside what
 * the gallery, Save, Share and the wallpaper each do.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
export function Art(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		return (
			<LandingSection id="art" tone="tinted" inset mix={[nearView(1100)]}>
				<div
					mix={[
						grid(),
						gap(10),
						raw({ alignItems: "center" }),
						at("lg", gridTemplate({ columns: "minmax(0, 1fr) minmax(0, 1fr)" })),
					]}
				>
					<div
						mix={[
							grid(),
							gap(4),
							gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") }),
							maxIs("30rem"),
							items("start"),
							mi("auto"),
							is("full"),
							at("lg", raw({ order: "-1" })),
						]}
					>
						<PuzzlePhone screen="unlock-the-art" copy={t} sizes="(min-width: 64rem) 240px, 45vw" />
						<div mix={[mbs(12)]}>
							<PuzzlePhone screen="your-gallery" copy={t} sizes="(min-width: 64rem) 240px, 45vw" />
						</div>
					</div>
					<div mix={[vstack({ gap: 8, align: "stretch" })]}>
						<LandingHeader>
							<LandingHeader.Eyebrow>{t.art.eyebrow}</LandingHeader.Eyebrow>
							<LandingHeader.Title>{t.art.title}</LandingHeader.Title>
							<LandingHeader.Description>{t.art.body}</LandingHeader.Description>
						</LandingHeader>
						<ul
							mix={[vstack({ gap: 5, align: "stretch" }), m(0), p(0), raw({ listStyle: "none" })]}
						>
							{t.art.points.map((point) => (
								<li
									key={point.title}
									mix={[
										vstack({ gap: 1, align: "start" }),
										pi(4),
										borderEdge("inline-start", { width: 2, color: "brand" }),
									]}
								>
									<Heading mix={[m(0), text("lg"), weight("semibold")]}>{point.title}</Heading>
									<p mix={[m(0), leading("relaxed"), fg("neutral")]}>{point.body}</p>
								</li>
							))}
						</ul>
					</div>
				</div>
			</LandingSection>
		);
	};
}
