/**
 * The band of Malfoid's landing that lists the pack's sets, each jumping to its stickers in the
 * gallery.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, repeat, vstack } from "@sdxc/u/layout";
import { at, motionSafe } from "@sdxc/u/responsive";
import { is, m, p, pbs } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { font, leading, text, weight } from "@sdxc/u/typography";
import { Heading, Link } from "@sdxc/ui";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { BandProps } from "~/resources/views/malfoid/landing/band";

import { MOOD_COVERS } from "~/resources/content/malfoid/landing";
import { STICKER_GROUPS } from "~/resources/content/malfoid/stickers";
import { nearView } from "~/resources/views/app-pages/near-view";
import { StickerImage } from "~/resources/views/malfoid/parts";

/**
 * The sets as a table of contents: a card for each everyday set naming it, saying what it's
 * for and showing the sticker that stands for it, then a compact row of the occasions, each
 * jumping to its ten stickers in the gallery.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
export function Moods(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		return (
			<LandingSection id="moods" tone="tinted" inset mix={[nearView(1200)]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t.moods.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.moods.title}</LandingHeader.Title>
					<LandingHeader.Description>{t.moods.description}</LandingHeader.Description>
				</LandingHeader>
				<ul
					mix={[
						grid(),
						gap(4),
						m(0),
						p(0),
						raw({ listStyle: "none" }),
						at("md", gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") })),
						at("xl", gridTemplate({ columns: repeat(5, "minmax(0, 1fr)") })),
					]}
				>
					{STICKER_GROUPS.everyday.map((category) => (
						<li
							key={category}
							mix={[
								grid(),
								p(5),
								rounded("xl"),
								raw({
									gridTemplateColumns: "5.5rem minmax(0, 1fr)",
									gridTemplateRows: "1fr auto auto auto 1fr",
									gridTemplateAreas:
										'"sticker ." "sticker title" "sticker body" "sticker link" "sticker ."',
									columnGap: "1rem",
									rowGap: "0.375rem",
									alignItems: "center",
									backgroundColor: "var(--app-card)",
								}),
								at("xl", [
									p(4),
									raw({
										gridTemplateColumns: "auto minmax(0, 1fr)",
										gridTemplateRows: "auto 1fr auto",
										gridTemplateAreas: '"sticker title" "body body" "link link"',
										columnGap: "0.75rem",
										rowGap: "0.5rem",
										alignItems: "start",
									}),
								]),
							]}
						>
							<div
								mix={[
									is(22),
									raw({ gridArea: "sticker" }),
									at("xl", [is(10), raw({ alignSelf: "center" })]),
								]}
							>
								<StickerImage id={MOOD_COVERS[category]} sizes="88px" decorative />
							</div>
							<Heading
								mix={[
									m(0),
									font("display"),
									text("xl"),
									weight("semibold"),
									raw({ gridArea: "title" }),
									at("xl", [text("base"), raw({ alignSelf: "center" })]),
								]}
							>
								{t.moodNames[category].name}
							</Heading>
							<p
								mix={[
									m(0),
									text("sm"),
									leading("relaxed"),
									fg("neutral"),
									raw({ gridArea: "body" }),
								]}
							>
								{t.moodNames[category].body}
							</p>
							<Link
								href={`#${category}`}
								mix={[text("sm"), raw({ gridArea: "link", justifySelf: "start" })]}
							>
								{t.moods.seeAll}
							</Link>
						</li>
					))}
				</ul>
				<div mix={[vstack({ gap: 4, align: "stretch" }), pbs(6)]}>
					<Heading mix={[m(0), font("display"), text("2xl"), weight("semibold")]}>
						{t.moods.occasions}
					</Heading>
					<ul
						mix={[
							grid(),
							gap(3),
							m(0),
							p(0),
							raw({ listStyle: "none" }),
							gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") }),
							at("md", gridTemplate({ columns: repeat(5, "minmax(0, 1fr)") })),
						]}
					>
						{STICKER_GROUPS.occasions.map((category) => (
							<li key={category} mix={[grid()]}>
								<a
									href={`#${category}`}
									title={t.moodNames[category].body}
									mix={[
										vstack({ gap: 2, align: "center" }),
										is("full"),
										p(3),
										rounded("xl"),
										text("sm"),
										leading("snug"),
										weight("medium"),
										fg("neutral.emphasis"),
										raw({
											justifyContent: "start",
											textAlign: "center",
											textDecoration: "none",
											backgroundColor: "var(--app-card)",
										}),
										motionSafe(raw({ transition: "transform 160ms ease" })),
										hover(raw({ transform: "rotate(-2deg) scale(1.03)" })),
									]}
								>
									<span mix={[is(16), raw({ display: "block" })]}>
										<StickerImage id={MOOD_COVERS[category]} sizes="64px" decorative />
									</span>
									{t.moodNames[category].name}
								</a>
							</li>
						))}
					</ul>
				</div>
			</LandingSection>
		);
	};
}
