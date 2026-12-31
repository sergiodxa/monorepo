/**
 * The band of Encore's landing about the nights the game is for, each led by the card that
 * belongs to it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, repeat, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { m, p, pbs, pi } from "@sdxc/u/size";
import { font, leading, text, weight } from "@sdxc/u/typography";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import { nearView } from "~/resources/views/app-pages/near-view";
import { copyOf, DeckCard } from "~/resources/views/encore/parts";

/** The bento's nights in order, each with the real card that fits it and the block it sits on. */
const NIGHTS = [
	{ key: "karaoke", card: "a015", tint: "var(--encore-violet)", tilt: -4 },
	{ key: "road", card: "a033", tint: "var(--encore-gold)", tilt: 3 },
	{ key: "holiday", card: "a080", tint: "var(--encore-coral)", tilt: -2 },
	{ key: "abroad", card: "a104", tint: "var(--encore-pink)", tilt: 4 },
	{ key: "newYear", card: "a045", tint: "var(--encore-gold)", tilt: -3 },
	{ key: "everyone", card: "a011", tint: "var(--encore-violet)", tilt: 2 },
] as const;

/**
 * The nights as a bento: six colour blocks, each led by the real card from the deck that
 * belongs to that night, tilted as if just dealt, shown at every width.
 *
 * @returns The render function producing the band.
 */
export function Details(handle: Handle) {
	return () => {
		let t = copyOf(handle).details;
		return (
			<LandingSection id="nights" mix={[nearView(1100)]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.title}</LandingHeader.Title>
					<LandingHeader.Description>{t.description}</LandingHeader.Description>
				</LandingHeader>
				<ul
					mix={[
						grid(),
						gap(4),
						m(0),
						p(0),
						raw({ listStyle: "none" }),
						at("md", gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") })),
						at("xl", gridTemplate({ columns: repeat(3, "minmax(0, 1fr)") })),
					]}
				>
					{NIGHTS.map((night) => (
						<li
							key={night.key}
							mix={[
								vstack({ gap: 2, align: "stretch" }),
								rounded("xl"),
								raw({
									overflow: "hidden",
									paddingBlockEnd: "1.5rem",
									background: `linear-gradient(160deg, color-mix(in srgb, ${night.tint} 22%, transparent), transparent 70%), var(--ui-landing-band-tint)`,
								}),
							]}
						>
							<div
								mix={[
									raw({
										inlineSize: "min(13rem, 70%)",
										marginInline: "auto",
										paddingBlock: "1.75rem 0.5rem",
										rotate: `${night.tilt}deg`,
									}),
								]}
							>
								<DeckCard card={night.card} />
							</div>
							<p
								mix={[
									m(0),
									pi(6),
									pbs(2),
									font("display"),
									text("xl"),
									weight("bold"),
									leading("tight"),
								]}
							>
								{t.items[night.key].title}
							</p>
							<p mix={[m(0), pi(6), text("sm"), fg("neutral"), leading("relaxed")]}>
								{t.items[night.key].body}
							</p>
						</li>
					))}
				</ul>
			</LandingSection>
		);
	};
}
