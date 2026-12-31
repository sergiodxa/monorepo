/**
 * The band of Malfoid Puzzle's landing with a seasonal spread of its illustrations.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, repeat } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { m, p, pbs } from "@sdxc/u/size";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { PuzzleArtwork } from "~/resources/content/malfoid/puzzle";
import type { BandProps } from "~/resources/views/malfoid/puzzle/landing/band";

import { nearView } from "~/resources/views/app-pages/near-view";
import { PuzzleArt } from "~/resources/views/malfoid/puzzle/parts";

/** The illustrations the scenes band shows, a seasonal spread of the 60. */
const SCENES: ReadonlyArray<PuzzleArtwork> = [
	"greenhouse-garden",
	"christmas-hot-cocoa",
	"weather-seasons-frosty-window",
	"matsuri-goldfish-scoop",
	"new-year-midnight-wish",
	"christmas-gift",
];

/**
 * A handful of the 60 illustrations, whole and unframed, so the art carries the band. They
 * load lazily as web derivatives; the full set stays in the app.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
export function Scenes(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		return (
			<LandingSection id="scenes" mix={[nearView(900)]}>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>{t.scenes.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.scenes.title}</LandingHeader.Title>
					<LandingHeader.Description>{t.scenes.body}</LandingHeader.Description>
				</LandingHeader>
				<ul
					mix={[
						grid(),
						gap(3),
						m(0),
						p(0),
						pbs(10),
						raw({ listStyle: "none" }),
						gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") }),
						at("md", gridTemplate({ columns: repeat(3, "minmax(0, 1fr)") })),
						at("xl", gridTemplate({ columns: repeat(6, "minmax(0, 1fr)") })),
					]}
				>
					{SCENES.map((art) => (
						<li key={art}>
							<PuzzleArt
								art={art}
								copy={t}
								sizes="(min-width: 80rem) 190px, (min-width: 48rem) 31vw, 48vw"
							/>
						</li>
					))}
				</ul>
			</LandingSection>
		);
	};
}
