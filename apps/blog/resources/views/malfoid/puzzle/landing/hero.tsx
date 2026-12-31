/**
 * The first screen of Malfoid Puzzle's landing: the promise, the App Store badge, and one of the
 * game's illustrations at full measure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { ArrowDownIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { rounded, shadow } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { is, m, maxIs, mi, pbs } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { LinkButton } from "@sdxc/ui";
import { LandingHeader, LandingHero } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import type { BandProps } from "~/resources/views/malfoid/puzzle/landing/band";

import { PUZZLE_ASSETS, PuzzleAppStoreCall } from "~/resources/views/malfoid/puzzle/parts";

/**
 * The first viewport: the headline as the `h1`, the promise, the App Store call, and the
 * library illustration at full measure. The panorama fills wide screens and its 3:2 crop
 * keeps Malfoid large on a phone; it loads eagerly, as the page's largest paint.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the hero.
 */
export function Hero(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		let hero = `${PUZZLE_ASSETS}/hero`;
		return (
			<LandingHero id="top" tone="plain">
				<LandingHero.Header layout="center">
					<LandingHeader.Eyebrow>{t.hero.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.hero.title}</LandingHeader.Title>
					<LandingHeader.Description>{t.hero.description}</LandingHeader.Description>
					<LandingHeader.Actions>
						<span
							mix={[
								hstack({ gap: 3, align: "center", justify: "center" }),
								raw({ flexWrap: "wrap" }),
							]}
						>
							<PuzzleAppStoreCall copy={t} />
							<LinkButton href="#play" variant="surface" mix={[landingCtaChrome()]}>
								{t.hero.howItPlays}
								<ArrowDownIcon size={16} aria-hidden="true" />
							</LinkButton>
						</span>
					</LandingHeader.Actions>
					<LandingHeader.Note>{t.promise}</LandingHeader.Note>
				</LandingHero.Header>
				<LandingHero.Media mix={[pbs(2)]}>
					<figure
						mix={[
							m(0),
							vstack({ gap: 3, align: "stretch" }),
							maxIs("72rem"),
							mi("auto"),
							is("full"),
						]}
					>
						<picture mix={[raw({ display: "block" })]}>
							<source
								media="(min-width: 48rem)"
								srcSet={`${hero}/wide-960.webp 960w, ${hero}/wide-1600.webp 1600w, ${hero}/wide-2400.webp 2400w`}
								sizes="(min-width: 72rem) 72rem, 100vw"
								width={2400}
								height={1029}
							/>
							<img
								src={`${hero}/crop-1200.webp`}
								srcSet={`${hero}/crop-640.webp 640w, ${hero}/crop-1200.webp 1200w`}
								sizes="100vw"
								alt={t.hero.heroAlt}
								width={1200}
								height={800}
								loading="eager"
								fetchpriority="high"
								decoding="async"
								mix={[
									raw({ display: "block", blockSize: "auto" }),
									is("full"),
									rounded("xl"),
									shadow("stage"),
								]}
							/>
						</picture>
						<figcaption mix={[text("xs"), fg("neutral.muted"), raw({ textAlign: "center" })]}>
							{t.hero.heroCaption}
						</figcaption>
					</figure>
				</LandingHero.Media>
			</LandingHero>
		);
	};
}
