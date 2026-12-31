/**
 * The first screen of Malfoid's landing: who she is, the App Store badge, and a line-up of her
 * stickers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { ArrowDownIcon } from "@sdxc/icons";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { hstack } from "@sdxc/u/layout";
import { is, m, maxIs, mi, p, pbs, pi } from "@sdxc/u/size";
import { LinkButton } from "@sdxc/ui";
import { LandingHeader, LandingHero } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import type { PageLocale } from "~/app/services/page-locale";
import type { StickerId } from "~/resources/content/malfoid/stickers";
import type { BandProps } from "~/resources/views/malfoid/landing/band";

import { AppStoreCall, StickerImage } from "~/resources/views/malfoid/parts";

/**
 * The first viewport: the headline as the `h1`, who Malfoid is, the App Store call, and five
 * stickers standing in a row on a platinum-cream stage, the proudest in the middle.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the hero.
 */
export function Hero(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		return (
			<LandingHero id="top" tone="plain">
				<LandingHero.Header layout="center">
					<LandingHeader.Eyebrow>{t.hero.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>
						<span mix={[raw({ "@media (max-width: 40rem)": { display: "none" } })]}>
							{t.hero.title}
						</span>
						<span mix={[raw({ "@media (min-width: 40.01rem)": { display: "none" } })]}>
							{t.hero.shortTitle}
						</span>
					</LandingHeader.Title>
					<LandingHeader.Description>{t.hero.description}</LandingHeader.Description>
					<LandingHeader.Actions>
						<span
							mix={[
								hstack({ gap: 3, align: "center", justify: "center" }),
								raw({ flexWrap: "wrap" }),
							]}
						>
							<AppStoreCall copy={t} />
							<LinkButton href="#stickers" variant="surface" mix={[landingCtaChrome()]}>
								{t.hero.seeAll}
								<ArrowDownIcon size={16} aria-hidden="true" />
							</LinkButton>
						</span>
					</LandingHeader.Actions>
					<LandingHeader.Note>{t.privacyLine}</LandingHeader.Note>
				</LandingHero.Header>
				<LandingHero.Media mix={[pbs(2)]}>
					<HeroStage locale={t.locale} />
				</LandingHero.Media>
			</LandingHero>
		);
	};
}

/** The hero's five stickers, left to right, with each one's share of the row and its lean. */
const HERO_LINEUP: ReadonlyArray<{ id: StickerId; share: number; tilt: number; wide?: boolean }> = [
	{ id: "eye-roll", share: 19, tilt: -7, wide: true },
	{ id: "blushing-look-away", share: 22, tilt: -3 },
	{ id: "smug", share: 28, tilt: 0 },
	{ id: "dramatic-crying", share: 22, tilt: 4 },
	{ id: "hugging-heart", share: 19, tilt: 7, wide: true },
];

/**
 * The stage: a rounded platinum-cream panel the stickers stand on, overlapping its top edge
 * like stickers pressed onto a page. A phone shows the middle three, each larger.
 *
 * @param handle Runtime handle carrying the language of the stickers' alt text.
 * @returns The render function producing the stage.
 */
function HeroStage(handle: Handle<{ locale: PageLocale }>) {
	return () => (
		<div mix={[maxIs("68rem"), mi("auto"), is("full"), raw({ position: "relative" })]}>
			<div
				aria-hidden="true"
				mix={[
					rounded("3xl"),
					raw({
						position: "absolute",
						insetInline: "0",
						insetBlock: "42% 0",
						backgroundColor: "var(--app-stage)",
					}),
				]}
			/>
			<ul
				mix={[
					hstack({ gap: 0, align: "end", justify: "center" }),
					m(0),
					p(0),
					pi(2),
					raw({
						listStyle: "none",
						position: "relative",
						paddingBlockEnd: "clamp(1rem, 3vw, 2rem)",
					}),
				]}
			>
				{HERO_LINEUP.map((pick, index) => (
					<li
						key={pick.id}
						mix={[
							raw({
								flex: `0 1 ${pick.share * 1.5}%`,
								rotate: `${pick.tilt}deg`,
								marginInline: "-3%",
								marginBlockEnd: index === 2 ? "2rem" : "0",
								"@media (min-width: 40rem)": { flexBasis: `${pick.share}%` },
							}),
							pick.wide
								? raw({ display: "none", "@media (min-width: 40rem)": { display: "block" } })
								: [],
						]}
					>
						<StickerImage
							id={pick.id}
							locale={handle.props.locale}
							sizes="(min-width: 68rem) 320px, 45vw"
							eager
						/>
					</li>
				))}
			</ul>
		</div>
	);
}
