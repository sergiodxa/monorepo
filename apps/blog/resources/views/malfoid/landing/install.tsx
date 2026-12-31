/**
 * The band of Malfoid's landing that shows how to find the stickers once they are installed, step
 * by step.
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
import { m, p, pbs } from "@sdxc/u/size";
import { font, leading, text, weight } from "@sdxc/u/typography";
import { Heading, Link } from "@sdxc/ui";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { BandProps } from "~/resources/views/malfoid/landing/band";

import { nearView } from "~/resources/views/app-pages/near-view";
import { inLocale, StickerImage } from "~/resources/views/malfoid/parts";
import routes from "~/routes/web";

/**
 * Installation in four numbered steps, from the App Store to a sticker stuck on a bubble,
 * with the support page one link away for anyone who gets lost.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
export function Install(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		return (
			<LandingSection id="install" tone="tinted" inset mix={[nearView(640)]}>
				<div
					mix={[
						grid(),
						gap(4),
						raw({ gridTemplateColumns: "minmax(0, 1fr) auto", alignItems: "end" }),
					]}
				>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t.install.eyebrow}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t.install.title}</LandingHeader.Title>
						<LandingHeader.Description>
							{t.install.lead}{" "}
							<Link href={inLocale(routes.malfoid.support.index.href(), t.locale)}>
								{t.install.helpLink}
							</Link>
							.
						</LandingHeader.Description>
					</LandingHeader>
					<div
						mix={[
							raw({
								inlineSize: "clamp(5rem, 18vw, 9rem)",
								rotate: "-5deg",
								marginBlockEnd: "var(--ui-landing-header-space)",
							}),
						]}
					>
						<StickerImage id="using-phone" sizes="144px" decorative />
					</div>
				</div>
				<ol
					mix={[
						grid(),
						gap(4),
						m(0),
						p(0),
						raw({ listStyle: "none" }),
						at("md", gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") })),
						at("xl", gridTemplate({ columns: repeat(4, "minmax(0, 1fr)") })),
					]}
				>
					{t.install.steps.map((step, index) => (
						<li
							key={step.title}
							mix={[
								vstack({ gap: 2, align: "start" }),
								p(5),
								rounded("xl"),
								raw({ backgroundColor: "var(--app-card)" }),
							]}
						>
							<span
								aria-hidden="true"
								mix={[
									font("display"),
									text("lg"),
									weight("semibold"),
									rounded("full"),
									raw({
										display: "grid",
										placeItems: "center",
										inlineSize: "2.25rem",
										blockSize: "2.25rem",
										color: "var(--malfoid-on-emerald)",
										backgroundColor: "var(--malfoid-emerald)",
									}),
								]}
							>
								{index + 1}
							</span>
							<Heading mix={[m(0), font("display"), text("xl"), weight("semibold"), pbs(2)]}>
								{step.title}
							</Heading>
							<p mix={[m(0), text("sm"), leading("relaxed"), fg("neutral")]}>{step.body}</p>
						</li>
					))}
				</ol>
			</LandingSection>
		);
	};
}
