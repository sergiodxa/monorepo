/**
 * The band of Malfoid's landing with every sticker of the pack, each opening larger beside the
 * message it answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, vstack } from "@sdxc/u/layout";
import { at, motionSafe } from "@sdxc/u/responsive";
import { is, m, maxIs, p, pbs, pi } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { font, text, weight } from "@sdxc/u/typography";
import { Heading, HeadingScope, Lightbox } from "@sdxc/ui";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { StickerGroup } from "~/resources/content/malfoid/stickers";
import type { BandProps } from "~/resources/views/malfoid/landing/band";

import { StickerPreload } from "~/resources/components/sticker-preload";
import { STICKER_GROUPS, STICKERS } from "~/resources/content/malfoid/stickers";
import { nearView } from "~/resources/views/app-pages/near-view";
import { Bubble, Reply } from "~/resources/views/malfoid/landing/conversation";
import { StickerImage } from "~/resources/views/malfoid/parts";

/** The id of the viewer every gallery tile opens. */
const VIEWER_ID = "malfoid-stickers";

/**
 * Every sticker in the pack, set by set under the headings the table of contents links to.
 * Each tile opens the viewer at that sticker, answering a friend's message at full size; the
 * arrows step through every sticker in the gallery's order, and the art loads ahead of the reader.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
export function Gallery(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		let locale = t.locale;
		return (
			<LandingSection id="stickers" mix={[nearView(6000)]}>
				<LandingHeader>
					<LandingHeader.Eyebrow>{t.gallery.eyebrow}</LandingHeader.Eyebrow>
					<LandingHeader.Title>{t.gallery.title}</LandingHeader.Title>
					<LandingHeader.Description>{t.gallery.description}</LandingHeader.Description>
				</LandingHeader>
				<div mix={[vstack({ gap: 14, align: "stretch" })]}>
					{(Object.keys(STICKER_GROUPS) as StickerGroup[]).map((group) => (
						<section
							key={group}
							aria-labelledby={`${group}-title`}
							mix={[vstack({ gap: 10, align: "stretch" })]}
						>
							<Heading
								id={`${group}-title`}
								mix={[m(0), font("display"), text("3xl"), weight("semibold")]}
							>
								{t.gallery.groups[group]}
							</Heading>
							<HeadingScope>
								{STICKER_GROUPS[group].map((category) => (
									<section key={category} id={category} aria-labelledby={`${category}-title`}>
										<Heading
											id={`${category}-title`}
											mix={[m(0), font("display"), text("xl"), weight("semibold"), fg("neutral")]}
										>
											{t.moodNames[category].name}
										</Heading>
										<ul
											mix={[
												grid(),
												gap(2),
												m(0),
												p(0),
												pbs(4),
												at("sm", gap(3)),
												raw({
													listStyle: "none",
													gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
													"@media (min-width: 64rem)": {
														gridTemplateColumns: "repeat(10, minmax(0, 1fr))",
													},
												}),
											]}
										>
											{STICKERS.filter((entry) => entry.category === category).map((entry) => (
												<li key={entry.id}>
													<Lightbox.Trigger
														lightbox={VIEWER_ID}
														index={STICKERS.indexOf(entry)}
														aria-label={t.gallery.open(entry.alt[locale])}
														mix={[
															is("full"),
															p(1),
															at("md", p(2)),
															rounded("lg"),
															raw({ backgroundColor: "var(--malfoid-tile)" }),
															motionSafe(raw({ transition: "transform 160ms ease" })),
															hover(raw({ transform: "rotate(-3deg) scale(1.04)" })),
														]}
													>
														<StickerImage
															id={entry.id}
															decorative
															sizes="(min-width: 64rem) 112px, 20vw"
														/>
													</Lightbox.Trigger>
												</li>
											))}
										</ul>
									</section>
								))}
							</HeadingScope>
						</section>
					))}
				</div>
				<StickerPreload />
				<Lightbox
					id={VIEWER_ID}
					label={t.gallery.viewer}
					labels={t.gallery.labels}
					items={STICKERS}
				>
					{(entry) => (
						<Lightbox.Slide key={entry.id}>
							<Lightbox.Art aria-label={t.gallery.reply(entry.prompt[locale], entry.alt[locale])}>
								<div
									mix={[
										vstack({ gap: 4, align: "stretch" }),
										is("full"),
										maxIs("32rem"),
										pi(14),
										at("md", pi(4)),
									]}
								>
									<Bubble>{entry.prompt[locale]}</Bubble>
									<Reply id={entry.id} locale={locale} tilt={-2} large decorative />
								</div>
							</Lightbox.Art>
							<Lightbox.Caption>{entry.alt[locale]}</Lightbox.Caption>
						</Lightbox.Slide>
					)}
				</Lightbox>
			</LandingSection>
		);
	};
}
