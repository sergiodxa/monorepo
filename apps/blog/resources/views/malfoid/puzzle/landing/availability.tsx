/**
 * The last band of Malfoid Puzzle's landing: where the game runs and where to get it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { rounded, shadow } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { mi } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui";
import { ClosingCta, LandingHeader } from "@sdxc/ui/landing";

import type { BandProps } from "~/resources/views/malfoid/puzzle/landing/band";

import { puzzleAppStoreUrl } from "~/config/malfoid-puzzle";
import { inLocale } from "~/resources/views/malfoid/parts";
import { PUZZLE_ASSETS, PuzzleAppStoreCall } from "~/resources/views/malfoid/puzzle/parts";
import routes from "~/routes/web";

/**
 * The closing call: whether the game can be downloaded yet, what it runs on, and the support
 * and privacy pages the listing links to.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
export function Availability(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		let live = puzzleAppStoreUrl() !== null;
		return (
			<ClosingCta id="download" spacing="compact" tone="tinted" inset>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>
						<img
							src={`${PUZZLE_ASSETS}/branding/icon-384.webp`}
							alt=""
							width={96}
							height={96}
							loading="lazy"
							decoding="async"
							mix={[raw({ display: "block" }), mi("auto"), rounded("xl"), shadow("stage")]}
						/>
					</LandingHeader.Eyebrow>
					<LandingHeader.Title>{live ? t.closing.liveTitle : t.closing.title}</LandingHeader.Title>
					<LandingHeader.Description>
						{live ? t.closing.liveDescription : t.closing.description} {t.closing.requirements}
					</LandingHeader.Description>
					<LandingHeader.Actions>
						<span mix={[vstack({ gap: 4, align: "center" })]}>
							<PuzzleAppStoreCall copy={t} />
							<span mix={[hstack({ gap: 5, align: "center" }), text("sm")]}>
								<Link href={inLocale(routes.malfoidPuzzle.support.index.href(), t.locale)}>
									{t.closing.support}
								</Link>
								<Link href={inLocale(routes.malfoidPuzzle.privacy.href(), t.locale)}>
									{t.closing.privacy}
								</Link>
							</span>
						</span>
					</LandingHeader.Actions>
				</LandingHeader>
			</ClosingCta>
		);
	};
}
